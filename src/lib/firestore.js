// Firestore utilities and data models
import { collection, doc, addDoc, setDoc, updateDoc, deleteDoc, getDoc, getDocs, query, where, orderBy, limit, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";

// Collections
export const COLLECTIONS = {
  USERS: "users",
  TUTORS: "tutors",
  STUDENTS: "students",
  REQUESTS: "requests",
  ASSIGNMENTS: "assignments",
  CHATS: "chats",
  MESSAGES: "messages",
  GRADES: "grades"
};

// User roles
export const USER_ROLES = {
  STUDENT: "student",
  TUTOR: "tutor"
};

// Request status
export const REQUEST_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected"
};

// Assignment status
export const ASSIGNMENT_STATUS = {
  ASSIGNED: "assigned",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  GRADED: "graded"
};

// Grade types
export const GRADE_TYPES = {
  LETTER: "letter",
  PERCENTAGE: "percentage",
  POINTS: "points"
};

// User operations
export const createUser = async (userData) => {
  try {
    const { uid, ...userDataWithoutUid } = userData;
    const docRef = doc(db, COLLECTIONS.USERS, uid);
    await setDoc(docRef, {
      ...userDataWithoutUid,
      createdAt: new Date()
    });
    return docRef;
  } catch (error) {
    console.error("Error creating user:", error);
    throw error;
  }
};

export const getUser = async (userId) => {
  try {
    console.log("Getting user document for ID:", userId);
    const docRef = doc(db, COLLECTIONS.USERS, userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      console.log("User document found:", data);
      return { id: docSnap.id, ...data };
    } else {
      console.log("User document not found for ID:", userId);
      return null;
    }
  } catch (error) {
    console.error("Error getting user:", error);
    throw error;
  }
};

export const updateUser = async (userId, updates) => {
  const docRef = doc(db, COLLECTIONS.USERS, userId);
  return await updateDoc(docRef, updates);
};

// Tutor operations
export const createTutorProfile = async (userId, tutorData) => {
  return await addDoc(collection(db, COLLECTIONS.TUTORS), {
    userId,
    ...tutorData,
    isActive: true,
    createdAt: new Date()
  });
};

export const getActiveTutors = async () => {
  const q = query(
    collection(db, COLLECTIONS.USERS),
    where("role", "==", "tutor")
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const getTutorByUserId = async (userId) => {
  const q = query(
    collection(db, COLLECTIONS.USERS),
    where("role", "==", "tutor")
  );
  const querySnapshot = await getDocs(q);
  // Find the tutor with matching userId
  const tutorDoc = querySnapshot.docs.find(doc => doc.id === userId);
  return tutorDoc ? { id: tutorDoc.id, ...tutorDoc.data() } : null;
};

// Student operations
export const createStudentProfile = async (userId, studentData) => {
  return await addDoc(collection(db, COLLECTIONS.STUDENTS), {
    userId,
    ...studentData,
    createdAt: new Date()
  });
};

export const getStudentByUserId = async (userId) => {
  const q = query(
    collection(db, COLLECTIONS.STUDENTS),
    where("userId", "==", userId)
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.length > 0 ? { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } : null;
};

// Request operations
export const createTutorRequest = async (studentId, tutorId, message = "") => {
  return await addDoc(collection(db, COLLECTIONS.REQUESTS), {
    studentId,
    tutorId,
    message,
    status: REQUEST_STATUS.PENDING,
    createdAt: new Date()
  });
};

export const getTutorRequests = async (tutorId) => {
  const q = query(
    collection(db, COLLECTIONS.REQUESTS),
    where("tutorId", "==", tutorId)
  );
  const querySnapshot = await getDocs(q);
  const requests = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

  // Sort by createdAt in descending order (most recent first)
  return requests.sort((a, b) => {
    const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
    const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
    return bTime - aTime;
  });
};

export const getStudentRequests = async (studentId) => {
  const q = query(
    collection(db, COLLECTIONS.REQUESTS),
    where("studentId", "==", studentId)
  );
  const querySnapshot = await getDocs(q);
  const requests = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

  // Sort by createdAt in descending order (most recent first)
  return requests.sort((a, b) => {
    const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
    const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
    return bTime - aTime;
  });
};

export const updateRequestStatus = async (requestId, status) => {
  const docRef = doc(db, COLLECTIONS.REQUESTS, requestId);
  return await updateDoc(docRef, { status, updatedAt: new Date() });
};

// Assignment operations
export const createAssignment = async (tutorId, studentId, assignmentData) => {
  return await addDoc(collection(db, COLLECTIONS.ASSIGNMENTS), {
    tutorId,
    studentId,
    ...assignmentData,
    status: ASSIGNMENT_STATUS.ASSIGNED,
    createdAt: new Date()
  });
};

export const getStudentAssignments = async (studentId) => {
  console.log("🔍 getStudentAssignments called for studentId:", studentId);
  const q = query(
    collection(db, COLLECTIONS.ASSIGNMENTS),
    where("studentId", "==", studentId)
  );
  const querySnapshot = await getDocs(q);
  const assignments = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

  console.log("📚 Found", assignments.length, "assignments for student", studentId);

  // Sort by createdAt in descending order (most recent first)
  return assignments.sort((a, b) => {
    const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
    const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
    return bTime - aTime;
  });
};

export const getTutorAssignments = async (tutorId) => {
  console.log("👨‍🏫 getTutorAssignments called for tutorId:", tutorId);
  console.log("🔒 SECURITY: Only returning assignments created by tutor", tutorId);

  const q = query(
    collection(db, COLLECTIONS.ASSIGNMENTS),
    where("tutorId", "==", tutorId)
  );
  const querySnapshot = await getDocs(q);
  const assignments = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

  console.log("📝 Found", assignments.length, "assignments created by tutor", tutorId);

  // Verify all assignments belong to this tutor (extra security check)
  const verifiedAssignments = assignments.filter(assignment => assignment.tutorId === tutorId);
  if (verifiedAssignments.length !== assignments.length) {
    console.error("🚨 SECURITY ALERT: Found assignments not belonging to tutor", tutorId);
  }

  // Sort by createdAt in descending order (most recent first)
  return verifiedAssignments.sort((a, b) => {
    const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
    const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
    return bTime - aTime;
  });
};

export const updateAssignmentStatus = async (assignmentId, status) => {
  const docRef = doc(db, COLLECTIONS.ASSIGNMENTS, assignmentId);
  return await updateDoc(docRef, { status, updatedAt: new Date() });
};

// Assignment answer operations
export const submitAssignmentAnswer = async (assignmentId, answerData) => {
  try {
    const docRef = doc(db, COLLECTIONS.ASSIGNMENTS, assignmentId);
    await updateDoc(docRef, {
      studentAnswer: answerData,
      status: ASSIGNMENT_STATUS.COMPLETED,
      updatedAt: new Date()
    });
    console.log("📝 Assignment answer submitted for assignment:", assignmentId);
    return true;
  } catch (error) {
    console.error("Error submitting assignment answer:", error);
    throw error;
  }
};

export const getAssignmentWithAnswer = async (assignmentId) => {
  try {
    const docRef = doc(db, COLLECTIONS.ASSIGNMENTS, assignmentId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    } else {
      console.log("Assignment not found:", assignmentId);
      return null;
    }
  } catch (error) {
    console.error("Error getting assignment with answer:", error);
    throw error;
  }
};

export const getAssignmentsByTutorAndStudent = async (tutorId, studentId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.ASSIGNMENTS),
      where("tutorId", "==", tutorId),
      where("studentId", "==", studentId)
    );
    
    const querySnapshot = await getDocs(q);
    const assignments = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    // Sort by createdAt in descending order (most recent first)
    return assignments.sort((a, b) => {
      const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
      const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
      return bTime - aTime;
    });
  } catch (error) {
    console.error("Error getting assignments by tutor and student:", error);
    throw error;
  }
};

// Chat operations
export const createChatSession = async (studentId, tutorId) => {
  return await addDoc(collection(db, COLLECTIONS.CHATS), {
    studentId,
    tutorId,
    createdAt: new Date(),
    lastMessage: null,
    lastMessageTime: null
  });
};

export const getChatSession = async (userId1, userId2) => {
  // Try to find chat with userId1 as student and userId2 as tutor
  const q1 = query(
    collection(db, COLLECTIONS.CHATS),
    where("studentId", "==", userId1),
    where("tutorId", "==", userId2)
  );
  
  try {
    const querySnapshot1 = await getDocs(q1);
    if (querySnapshot1.docs.length > 0) {
      return { id: querySnapshot1.docs[0].id, ...querySnapshot1.docs[0].data() };
    }
  } catch (error) {
    console.warn("Composite index error for userId1+userId2, trying alternative query");
  }

  // Try to find chat with userId2 as student and userId1 as tutor
  const q2 = query(
    collection(db, COLLECTIONS.CHATS),
    where("studentId", "==", userId2),
    where("tutorId", "==", userId1)
  );
  
  try {
    const querySnapshot2 = await getDocs(q2);
    if (querySnapshot2.docs.length > 0) {
      return { id: querySnapshot2.docs[0].id, ...querySnapshot2.docs[0].data() };
    }
  } catch (error) {
    console.warn("Composite index error for userId2+userId1, trying fallback query");
  }

  // Fallback: query by one user and filter in code
  const q3 = query(
    collection(db, COLLECTIONS.CHATS),
    where("studentId", "==", userId1)
  );
  const querySnapshot3 = await getDocs(q3);
  const chatDoc = querySnapshot3.docs.find(doc => doc.data().tutorId === userId2);
  if (chatDoc) {
    return { id: chatDoc.id, ...chatDoc.data() };
  }

  // Final fallback: query by the other user
  const q4 = query(
    collection(db, COLLECTIONS.CHATS),
    where("studentId", "==", userId2)
  );
  const querySnapshot4 = await getDocs(q4);
  const chatDoc2 = querySnapshot4.docs.find(doc => doc.data().tutorId === userId1);
  return chatDoc2 ? { id: chatDoc2.id, ...chatDoc2.data() } : null;
};

export const sendMessage = async (chatId, senderId, message) => {
  const messageData = {
    chatId,
    senderId,
    message,
    timestamp: new Date(),
    readBy: [senderId] // Mark as read by sender immediately
  };

  // Add message
  await addDoc(collection(db, COLLECTIONS.MESSAGES), messageData);

  // Update chat's last message
  const chatRef = doc(db, COLLECTIONS.CHATS, chatId);
  await updateDoc(chatRef, {
    lastMessage: message,
    lastMessageTime: new Date()
  });
};

export const getChatMessages = (chatId, callback) => {
  const q = query(
    collection(db, COLLECTIONS.MESSAGES),
    where("chatId", "==", chatId)
  );

  return onSnapshot(q, (querySnapshot) => {
    const messages = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Sort messages by timestamp in ascending order
    messages.sort((a, b) => {
      const aTime = a.timestamp?.toDate?.() || new Date(a.timestamp);
      const bTime = b.timestamp?.toDate?.() || new Date(b.timestamp);
      return aTime - bTime;
    });
    
    callback(messages);
  });
};

export const getLastMessageForChat = async (chatId) => {
  try {
    // First try the composite query (requires index)
    try {
      const q = query(
        collection(db, COLLECTIONS.MESSAGES),
        where("chatId", "==", chatId),
        orderBy("timestamp", "desc"),
        limit(1)
      );

      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const lastMessageDoc = querySnapshot.docs[0];
        return {
          id: lastMessageDoc.id,
          ...lastMessageDoc.data()
        };
      }
    } catch (indexError) {
      console.warn("Composite index not available for getLastMessageForChat, using fallback query");
    }

    // Fallback: Get all messages for this chat and find the latest in code
    const q = query(
      collection(db, COLLECTIONS.MESSAGES),
      where("chatId", "==", chatId)
    );

    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      // Sort messages by timestamp in descending order and get the first one
      const messages = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      messages.sort((a, b) => {
        const aTime = a.timestamp?.toDate?.() || new Date(a.timestamp || 0);
        const bTime = b.timestamp?.toDate?.() || new Date(b.timestamp || 0);
        return bTime - aTime;
      });

      return messages[0];
    }

    return null;
  } catch (error) {
    console.error("Error getting last message:", error);
    return null;
  }
};

export const getUnreadMessageCount = async (chatId, userId) => {
  try {
    // Get all messages from others in this chat
    const q = query(
      collection(db, COLLECTIONS.MESSAGES),
      where("chatId", "==", chatId),
      where("senderId", "!=", userId)
    );

    const querySnapshot = await getDocs(q);

    // Count messages that haven't been read by this user
    let unreadCount = 0;
    querySnapshot.docs.forEach(doc => {
      const messageData = doc.data();
      const readBy = messageData.readBy || [];
      if (!readBy.includes(userId)) {
        unreadCount++;
      }
    });

    return unreadCount;
  } catch (error) {
    console.error("Error getting unread count:", error);
    return 0;
  }
};

export const markMessagesAsRead = async (chatId, userId) => {
  try {
    // Get all messages from others in this chat
    const q = query(
      collection(db, COLLECTIONS.MESSAGES),
      where("chatId", "==", chatId),
      where("senderId", "!=", userId)
    );

    const querySnapshot = await getDocs(q);

    // Update each message to mark as read by this user
    const updatePromises = querySnapshot.docs.map(async (messageDoc) => {
      const messageData = messageDoc.data();
      const readBy = messageData.readBy || [];

      if (!readBy.includes(userId)) {
        await updateDoc(messageDoc.ref, {
          readBy: [...readBy, userId],
          readAt: new Date()
        });
      }
    });

    await Promise.all(updatePromises);
    return true;
  } catch (error) {
    console.error("Error marking messages as read:", error);
    throw error;
  }
};

// Assignment grade operations (grades stored directly in assignment)
export const gradeAssignment = async (assignmentId, gradeData) => {
  try {
    const docRef = doc(db, COLLECTIONS.ASSIGNMENTS, assignmentId);
    await updateDoc(docRef, {
      grade: {
        ...gradeData,
        gradedAt: new Date()
      },
      status: ASSIGNMENT_STATUS.GRADED,
      updatedAt: new Date()
    });
    console.log("📝 Assignment graded:", assignmentId);
    return true;
  } catch (error) {
    console.error("Error grading assignment:", error);
    throw error;
  }
};

export const updateAssignmentGrade = async (assignmentId, gradeData) => {
  try {
    const docRef = doc(db, COLLECTIONS.ASSIGNMENTS, assignmentId);
    await updateDoc(docRef, {
      grade: {
        ...gradeData,
        updatedAt: new Date()
      },
      updatedAt: new Date()
    });
    console.log("📝 Assignment grade updated:", assignmentId);
    return true;
  } catch (error) {
    console.error("Error updating assignment grade:", error);
    throw error;
  }
};

// Legacy grade operations (for backward compatibility)
export const createGrade = async (assignmentId, studentId, tutorId, gradeData) => {
  try {
    // Store grade directly in assignment instead of separate collection
    return await gradeAssignment(assignmentId, {
      ...gradeData,
      tutorId,
      studentId
    });
  } catch (error) {
    console.error("Error creating grade:", error);
    throw error;
  }
};

export const updateGrade = async (gradeId, updates) => {
  // This function is kept for compatibility but needs assignmentId
  // It's better to use updateAssignmentGrade directly
  console.warn("updateGrade is deprecated, use updateAssignmentGrade instead");
  throw new Error("Please use updateAssignmentGrade with assignmentId instead");
};

export const getGrade = async (assignmentId, studentId) => {
  try {
    const assignment = await getAssignmentWithAnswer(assignmentId);
    if (assignment && assignment.grade && assignment.studentId === studentId) {
      return assignment.grade;
    }
    return null;
  } catch (error) {
    console.error("Error getting grade:", error);
    throw error;
  }
};

export const getAssignmentGrades = async (assignmentId) => {
  try {
    const assignment = await getAssignmentWithAnswer(assignmentId);
    if (assignment && assignment.grade) {
      return [{
        id: assignmentId,
        assignmentId,
        studentId: assignment.studentId,
        tutorId: assignment.tutorId,
        ...assignment.grade
      }];
    }
    return [];
  } catch (error) {
    console.error("Error getting assignment grades:", error);
    throw error;
  }
};

export const getStudentGrades = async (studentId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.GRADES),
      where("studentId", "==", studentId),
      orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error("Error getting student grades:", error);
    throw error;
  }
};

export const getTutorGrades = async (tutorId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.GRADES),
      where("tutorId", "==", tutorId),
      orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error("Error getting tutor grades:", error);
    throw error;
  }
};

export const deleteGrade = async (gradeId) => {
  try {
    const docRef = doc(db, COLLECTIONS.GRADES, gradeId);
    await deleteDoc(docRef);

    // Note: You might want to update the assignment status back to completed
    // if the grade is deleted, but that depends on your business logic

    return true;
  } catch (error) {
    console.error("Error deleting grade:", error);
    throw error;
  }
};