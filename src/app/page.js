"use client";

import { useAuth } from "../components/AuthContext";
import LoginForm from "../components/LoginForm";
import NavHeader from "../components/NavHeader";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ErrorBoundary from "../components/ErrorBoundary";

function HomeContent() {
  const { user, loading, error, updateUserRole } = useAuth();
  const router = useRouter();
  const [showFallback, setShowFallback] = useState(false);
  const [debugInfo, setDebugInfo] = useState({});
  const [updatingRole, setUpdatingRole] = useState(false);

  useEffect(() => {
    // Debug information
    setDebugInfo({
      user: !!user,
      loading,
      error: !!error,
      userRole: user?.role,
      userId: user?.uid,
      userEmail: user?.email,
      userName: user?.name,
      timestamp: new Date().toISOString()
    });

    if (!loading && user) {
      console.log("Redirecting user with role:", user.role);
      // Redirect based on user role
      if (user.role === "student") {
        console.log("Redirecting to student dashboard");
        router.push("/student");
      } else if (user.role === "tutor") {
        console.log("Redirecting to tutor dashboard");
        router.push("/tutor");
      } else {
        console.log("Unknown user role:", user.role);
        // Don't set error here as setError is not defined in this component
        console.error("Invalid user role detected:", user.role);
      }
    }
  }, [user, loading, router]);

  // Show fallback after 5 seconds if still loading
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) {
        setShowFallback(true);
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [loading]);

  if (loading && !showFallback) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <div className="text-xl">Loading...</div>
          <p className="text-sm text-gray-500 mt-2">Initializing Firebase connection</p>
          
        </div>
      </div>
    );
  }

  if (showFallback) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
          <div className="text-yellow-500 text-6xl mb-4">⏳</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Connection Timeout</h2>
          <div className="space-y-2">
            <button
              onClick={() => window.location.reload()}
              className="w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Retry
            </button>
            <a
              href="/test"
              className="block w-full px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 text-center"
            >
              Test Firebase Connection
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Configuration Error</h2>
          <p className="text-gray-600 mb-4">
            There seems to be an issue with the application configuration.
          </p>
          <div className="bg-red-50 border border-red-200 rounded p-4 text-left mb-4">
            <p className="text-sm text-red-800 font-mono">{error}</p>
          </div>
          
          <div className="space-y-2">
            <button
              onClick={() => window.location.reload()}
              className="w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Retry
            </button>
            <a
              href="/test"
              className="block w-full px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 text-center"
            >
              Test Connection
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <NavHeader showBackButton={false} showBranding={true} variant="compact" />
        <div className="container mx-auto px-4 pt-8">
          <div className="max-w-md mx-auto">
            <LoginForm />
            
          </div>
        </div>
      </div>
    );
  }

  // Handle case where user exists but has no role
  if (user && !user.role) {
    return (
      <div className="min-h-screen bg-gray-50">
        <NavHeader showBackButton={false} showBranding={true} variant="compact" />
        <div className="container mx-auto px-4 pt-8">
          <div className="max-w-md mx-auto">
            <div className="text-center">
              <div className="text-yellow-500 text-6xl mb-4">👤</div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Complete Your Profile</h2>
              <p className="text-gray-600 mb-4">
                Welcome! It looks like your account needs to be set up. Please choose your role to continue.
              </p>
              <div className="space-y-3">
                <button
                  onClick={async () => {
                    setUpdatingRole(true);
                    const result = await updateUserRole("student");
                    setUpdatingRole(false);
                    if (result.success) {
                      router.push("/student");
                    } else {
                      alert("Failed to update role: " + result.error);
                    }
                  }}
                  disabled={updatingRole}
                  className="w-full px-4 py-3 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
                >
                  {updatingRole ? "Setting up..." : "Continue as Student"}
                </button>
                <button
                  onClick={async () => {
                    setUpdatingRole(true);
                    const result = await updateUserRole("tutor");
                    setUpdatingRole(false);
                    if (result.success) {
                      router.push("/tutor");
                    } else {
                      alert("Failed to update role: " + result.error);
                    }
                  }}
                  disabled={updatingRole}
                  className="w-full px-4 py-3 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
                >
                  {updatingRole ? "Setting up..." : "Continue as Tutor"}
                </button>
              </div>
              <div className="mt-4 p-4 bg-gray-50 rounded text-sm">
                <p className="text-gray-600 mb-2">If you're having issues with an existing account:</p>
                <button
                  onClick={() => {
                    // Force refresh user data
                    window.location.reload();
                  }}
                  className="px-3 py-1 bg-gray-500 text-white rounded text-xs hover:bg-gray-600"
                >
                  Refresh Data
                </button>
              </div>
              
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null; // Will redirect
}

export default function Home() {
  return (
    <ErrorBoundary>
      <HomeContent />
    </ErrorBoundary>
  );
}
