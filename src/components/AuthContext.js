"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import { collection, query, where, getDocs, doc, deleteDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { createUser, getUser, updateUser } from "../lib/firestore";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        console.log("Initializing Firebase Auth...");
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          if (!mounted) return;

          try {
            console.log("Auth state changed:", firebaseUser ? "User logged in" : "No user");
            if (firebaseUser) {
              console.log("User UID:", firebaseUser.uid);
              console.log("User email:", firebaseUser.email);
              // Get user data from Firestore
              console.log("Fetching user data from Firestore...");
              const userData = await getUser(firebaseUser.uid);
              console.log("User data from Firestore:", userData);

              if (!userData) {
                console.warn("No user data found in Firestore. Checking for existing user with different ID format...");

                // Try to find user by email instead of UID (for migration purposes)
                try {
                  const usersRef = collection(db, "users");
                  const q = query(usersRef, where("email", "==", firebaseUser.email));
                  const querySnapshot = await getDocs(q);

                  if (!querySnapshot.empty) {
                    const existingUser = querySnapshot.docs[0];
                    console.log("Found existing user by email:", existingUser.data());

                    // Update the existing user document to use UID as document ID
                    const existingData = existingUser.data();
                    await createUser({
                      uid: firebaseUser.uid,
                      email: firebaseUser.email,
                      role: existingData.role || existingData.userType || "student",
                      name: existingData.name || existingData.firstName || firebaseUser.email?.split('@')[0] || "User"
                    });

                    // Delete the old document
                    await deleteDoc(doc(db, "users", existingUser.id));
                    console.log("Migrated user data to new format");

                    const newUserData = await getUser(firebaseUser.uid);
                    setUser({ ...firebaseUser, ...newUserData });
                    return;
                  }
                } catch (migrationError) {
                  console.error("Migration failed:", migrationError);
                }

                // If no existing user found, create new profile
                console.warn("No existing user found. Creating new profile...");
                try {
                  // Create a default user profile
                  const userProfile = {
                    uid: firebaseUser.uid,
                    email: firebaseUser.email,
                    role: "student", // Default role
                    name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || "User"
                  };
                  console.log("Creating user profile:", userProfile);

                  await createUser(userProfile);
                  console.log("Default user profile created");

                  // Instead of fetching again, use the data we just created
                  const newUserData = {
                    uid: firebaseUser.uid,
                    email: firebaseUser.email,
                    role: "student",
                    name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || "User",
                    createdAt: new Date()
                  };
                  console.log("Using created user data:", newUserData);

                  setUser({ ...firebaseUser, ...newUserData });
                } catch (createError) {
                  console.error("Failed to create user profile:", createError);
                  setError("Failed to create user profile. Please contact support.");
                  setUser(null);
                }
              } else {
                // Ensure we have role field for compatibility
                const processedUserData = {
                  ...userData,
                  role: userData?.role || userData?.userType // Use role if available, otherwise userType
                };

                setUser({ ...firebaseUser, ...processedUserData });

                // Request notification permission after user is authenticated
                if (typeof window !== 'undefined' && 'Notification' in window) {
                  if (Notification.permission === 'default') {
                    try {
                      await Notification.requestPermission();
                    } catch (error) {
                      console.log('Notification permission request failed:', error);
                    }
                  }
                }
              }
            } else {
              setUser(null);
            }
          } catch (err) {
            console.error("Error fetching user data:", err);
            setError(err.message);
            setUser(null);
          } finally {
            setLoading(false);
          }
        });

        return unsubscribe;
      } catch (err) {
        console.error("Error setting up auth listener:", err);
        if (mounted) {
          setError(err.message);
          setLoading(false);
        }
      }
    };

    const cleanup = initializeAuth();

    return () => {
      mounted = false;
      cleanup?.then(unsubscribe => unsubscribe?.());
    };
  }, []);

  const register = async (email, password, role, profileData) => {
    try {
      const { user: firebaseUser } = await createUserWithEmailAndPassword(auth, email, password);

      // Create user document in Firestore
      await createUser({
        uid: firebaseUser.uid,
        email,
        role,
        ...profileData
      });

      return { success: true };
    } catch (error) {
      console.error("Registration error:", error);
      return { success: false, error: error.message };
    }
  };

  const login = async (email, password) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      return { success: true };
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      return { success: true };
    } catch (error) {
      console.error("Logout error:", error);
      return { success: false, error: error.message };
    }
  };

  const updateUserRole = async (role) => {
    if (!user) return { success: false, error: "No user logged in" };

    try {
      await updateUser(user.uid, { role });
      // Update local user state
      setUser({ ...user, role });
      return { success: true };
    } catch (error) {
      console.error("Error updating user role:", error);
      return { success: false, error: error.message };
    }
  };

  const value = {
    user,
    loading,
    error,
    register,
    login,
    logout,
    updateUserRole
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}