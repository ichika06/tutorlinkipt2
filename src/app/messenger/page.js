"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/AuthContext";
import { useRouter } from "next/navigation";
import {
  getTutorRequests,
  getStudentRequests,
  getUser,
  createAssignment,
  getChatSession,
  getLastMessageForChat,
  getUnreadMessageCount,
  markMessagesAsRead
} from "@/lib/firestore";
import { REQUEST_STATUS, ASSIGNMENT_STATUS } from "@/lib/firestore";
import { onSnapshot, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";
import BackButton from "@/components/BackButton";
import NavHeader from "@/components/NavHeader";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, AlarmClockCheck } from "lucide-react";

export default function MessengerPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [assignmentData, setAssignmentData] = useState({
    title: "",
    description: "",
    dueDate: "",
    bookTitle: "",
    bookAuthor: ""
  });
  const [isPageActive, setIsPageActive] = useState(true);
  const [totalUnreadCount, setTotalUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    loadContacts();

    // Handle page visibility and focus
    const handleVisibilityChange = () => {
      setIsPageActive(!document.hidden && document.hasFocus());
    };

    const handleFocus = () => setIsPageActive(true);
    const handleBlur = () => setIsPageActive(false);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, [user]);

  // Calculate total unread count whenever contacts change
  useEffect(() => {
    const total = contacts.reduce((sum, contact) => sum + (contact.unreadCount || 0), 0);
    setTotalUnreadCount(total);
  }, [contacts]);

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Function to show browser notifications
  const showMessageNotification = (message, senderName, chatId) => {
    if (!isPageActive && 'Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification(`New message from ${senderName}`, {
        body: message,
        icon: '/favicon.ico',
        tag: `chat-${chatId}`,
      });

      notification.onclick = () => {
        window.focus();
        router.push(`/chat/${user.role === 'tutor' ? contacts.find(c => c.chatId === chatId)?.studentId : contacts.find(c => c.chatId === chatId)?.tutorId}`);
        notification.close();
      };

      // Auto-close after 5 seconds
      setTimeout(() => notification.close(), 5000);
    }
  };

  useEffect(() => {
    if (!user || contacts.length === 0) return;

    // Set up real-time listeners for each chat session
    const unsubscribeFunctions = [];

    contacts.forEach(async (contact) => {
      if (contact.chatId) {
        const unsubscribe = onSnapshot(
          collection(db, "chats", contact.chatId, "messages"),
          async (snapshot) => {
            // Only update if there are actual changes and we have contacts loaded
            if (!snapshot.empty && contacts.length > 0) {
              try {
                // Check for new messages to show notifications
                const newMessages = snapshot.docChanges().filter(change =>
                  change.type === 'added' && change.doc.data().senderId !== user.uid
                );

                if (newMessages.length > 0) {
                  const latestMessage = newMessages[newMessages.length - 1].doc.data();
                  const senderContact = contacts.find(c => c.chatId === contact.chatId);
                  if (senderContact) {
                    showMessageNotification(
                      latestMessage.message,
                      senderContact.contact?.name || senderContact.contact?.email || 'Someone',
                      contact.chatId
                    );
                  }
                }

                // Update unread count for this specific contact
                const updatedUnreadCount = await getUnreadMessageCount(contact.chatId, user.uid);
                setContacts(prevContacts =>
                  prevContacts.map(c =>
                    c.chatId === contact.chatId
                      ? { ...c, unreadCount: updatedUnreadCount }
                      : c
                  )
                );
              } catch (error) {
                console.error("Error updating unread count:", error);
              }
            }
          }
        );
        unsubscribeFunctions.push(unsubscribe);
      }
    });

    return () => {
      unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
    };
  }, [user, contacts]);

  // Update page title with unread count
  useEffect(() => {
    const baseTitle = user?.role === "tutor" ? "My Students" : "My Tutors";
    if (totalUnreadCount > 0) {
      document.title = `(${totalUnreadCount}) ${baseTitle} - TutorLink`;
    } else {
      document.title = `${baseTitle} - TutorLink`;
    }

    // Cleanup on unmount
    return () => {
      document.title = "TutorLink";
    };
  }, [totalUnreadCount, user?.role]);

  const loadContacts = async () => {
    if (!user) return;

    try {
      let contactRequests = [];

      if (user.role === "tutor") {
        // For tutors, get approved student requests
        const requests = await getTutorRequests(user.uid);
        contactRequests = requests.filter(r => r.status === REQUEST_STATUS.APPROVED);
      } else if (user.role === "student") {
        // For students, get their approved requests
        const requests = await getStudentRequests(user.uid);
        contactRequests = requests.filter(r => r.status === REQUEST_STATUS.APPROVED);
      }

      // Get student/tutor details for each contact
      const contactsWithDetails = await Promise.all(
        contactRequests.map(async (request) => {
          const contactUser = await getUser(
            user.role === "tutor" ? request.studentId : request.tutorId
          );

          // Get chat session for this contact
          const chatSession = await getChatSession(
            user.role === "tutor" ? user.uid : user.uid,
            user.role === "tutor" ? request.studentId : request.tutorId
          );

          let lastMessage = "No messages yet";
          let lastMessageTime = request.createdAt;
          let unreadCount = 0;

          if (chatSession) {
            // Get last message for this chat
            const lastMsg = await getLastMessageForChat(chatSession.id);
            if (lastMsg) {
              lastMessage = lastMsg.text;
              lastMessageTime = lastMsg.timestamp;
            }

            // Get unread message count
            unreadCount = await getUnreadMessageCount(chatSession.id, user.uid);
          }

          return {
            ...request,
            contact: contactUser,
            chatId: chatSession?.id,
            lastMessage,
            lastMessageTime,
            unreadCount
          };
        })
      );

      setContacts(contactsWithDetails);
    } catch (error) {
      console.error("Error loading contacts:", error);
    } finally {
      setLoading(false);
    }
  };

  const openChat = async (contactId) => {
    // Find the contact to get the chatId
    const contact = contacts.find(c =>
      (user.role === "tutor" ? c.studentId : c.tutorId) === contactId
    );

    if (contact?.chatId) {
      // Mark messages as read before opening chat
      await markMessagesAsRead(contact.chatId, user.uid);
    }

    if (user.role === "tutor") {
      router.push(`/chat/${contactId}`);
    } else {
      // For students, contactId is the tutor ID
      router.push(`/chat/${contactId}`);
    }
  };

  const openAssignmentModal = (student) => {
    setSelectedStudent(student);
    setShowAssignmentModal(true);
  };

  const createNewAssignment = async () => {
    if (!selectedStudent || !assignmentData.title.trim()) return;

    try {
      // For tutors, the studentId is in selectedStudent.studentId
      // For the contact structure, it's available as selectedStudent.studentId
      const studentId = selectedStudent.studentId;
      
      await createAssignment(user.uid, studentId, {
        title: assignmentData.title,
        description: assignmentData.description,
        dueDate: assignmentData.dueDate ? new Date(assignmentData.dueDate) : null,
        bookTitle: assignmentData.bookTitle,
        bookAuthor: assignmentData.bookAuthor
      });

      setShowAssignmentModal(false);
      setAssignmentData({
        title: "",
        description: "",
        dueDate: "",
        bookTitle: "",
        bookAuthor: ""
      });
      setSelectedStudent(null);
      alert("Assignment created successfully!");
    } catch (error) {
      console.error("Error creating assignment:", error);
      alert("Failed to create assignment. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Loading your contacts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavHeader 
        title={user?.role === "tutor" ? "My Students" : "My Tutors"} 
        showBranding={true} 
        unreadCount={totalUnreadCount}
      />

      <div className="max-w-4xl mx-auto py-8 px-4">
        {/* Unread Messages Summary */}
        {totalUnreadCount > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 animate-pulse">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <MessageCircle className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-blue-900">
                    {totalUnreadCount} New Message{totalUnreadCount !== 1 ? 's' : ''}
                  </h3>
                  <p className="text-sm text-blue-700">
                    You have unread messages from your {user?.role === "tutor" ? "students" : "tutors"}
                  </p>
                </div>
              </div>
              <Badge className="bg-blue-600 text-white px-3 py-1 animate-bounce">
                {totalUnreadCount}
              </Badge>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6">
            <p className="text-gray-600 mb-6">
              {user?.role === "tutor"
                ? "Manage your approved students and create assignments"
                : "Chat with your approved tutors"
              }
            </p>
            {contacts.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">💬</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No contacts yet</h3>
                <p className="text-gray-600">
                  {user?.role === "tutor"
                    ? "Students will appear here once you approve their requests."
                    : "Approved tutors will appear here once they accept your requests."
                  }
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {contacts.map((contact) => (
                  <div key={contact.id} className={`border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer ${contact.unreadCount > 0 ? 'bg-blue-50 border-blue-200' : ''}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 flex-1" onClick={() => openChat(user.role === "tutor" ? contact.studentId : contact.tutorId)}>
                        <div className="relative">
                          <Avatar className="w-12 h-12">
                            <AvatarImage src={contact.contact?.photoURL} alt={contact.contact?.name} />
                            <AvatarFallback className="bg-blue-500 text-white text-lg">
                              {contact.contact?.name?.charAt(0).toUpperCase() || "?"}
                            </AvatarFallback>
                          </Avatar>
                          {contact.unreadCount > 0 && (
                            <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                              {contact.unreadCount > 99 ? '99+' : contact.unreadCount}
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-gray-900">
                              {contact.contact?.name || "Unknown User"}
                            </h3>
                            <p className="text-xs text-gray-500">
                              {contact.lastMessageTime && new Date(contact.lastMessageTime?.toDate?.() || contact.lastMessageTime).toLocaleDateString()}
                            </p>
                          </div>
                          <p className={`text-sm ${contact.unreadCount > 0 ? 'text-gray-900 font-medium' : 'text-gray-600'}`}>
                            {contact.lastMessage}
                          </p>
                          {contact.unreadCount > 0 && (
                            <p className="text-xs text-blue-600 font-medium mt-1">
                              {contact.unreadCount} new message{contact.unreadCount > 1 ? 's' : ''}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex space-x-2 ml-4">
                        <button
                          onClick={() => openChat(user.role === "tutor" ? contact.studentId : contact.tutorId)}
                          className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center space-x-2"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span className="hidden sm:inline">Chat</span>
                        </button>

                        {user?.role === "tutor" && (
                          <button
                            onClick={() => openAssignmentModal(contact)}
                            className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors flex items-center space-x-2"
                          >
                            <AlarmClockCheck />
                            <span className="hidden sm:inline">Assign</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Assignment Modal */}
      {showAssignmentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              Create Assignment for {selectedStudent?.contact?.name}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Assignment Title *
                </label>
                <input
                  type="text"
                  value={assignmentData.title}
                  onChange={(e) => setAssignmentData({...assignmentData, title: e.target.value})}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter assignment title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={assignmentData.description}
                  onChange={(e) => setAssignmentData({...assignmentData, description: e.target.value})}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  rows="3"
                  placeholder="Describe the assignment"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={assignmentData.dueDate}
                  onChange={(e) => setAssignmentData({...assignmentData, dueDate: e.target.value})}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Book Title (Optional)
                </label>
                <input
                  type="text"
                  value={assignmentData.bookTitle}
                  onChange={(e) => setAssignmentData({...assignmentData, bookTitle: e.target.value})}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter book title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Book Author (Optional)
                </label>
                <input
                  type="text"
                  value={assignmentData.bookAuthor}
                  onChange={(e) => setAssignmentData({...assignmentData, bookAuthor: e.target.value})}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter book author"
                />
              </div>
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowAssignmentModal(false)}
                className="flex-1 bg-gray-500 text-white py-2 rounded-lg hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={createNewAssignment}
                disabled={!assignmentData.title.trim()}
                className="flex-1 bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 disabled:opacity-50"
              >
                Create Assignment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
