"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/components/AuthContext";
import { useParams } from "next/navigation";
import {
  getChatSession,
  createChatSession,
  sendMessage,
  getChatMessages,
  getUser,
  COLLECTIONS
} from "@/lib/firestore";
import { doc, setDoc, onSnapshot, deleteDoc, collection, query, where, getDocs, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import ChatLayout from "@/components/ChatLayout";
import GradeManagement from "@/components/GradeManagement";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Loader2, CheckCheck, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import BackButton from "@/components/BackButton";
import NavHeader from "@/components/NavHeader";

export default function ChatPage() {
  const { user } = useAuth();
  const params = useParams();
  const studentId = params.studentId;
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [otherUser, setOtherUser] = useState(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const [isChatActive, setIsChatActive] = useState(true);
  const [gradeManagementOpen, setGradeManagementOpen] = useState(false);
  const [selectedAssignmentForGrading, setSelectedAssignmentForGrading] = useState(null);

  useEffect(() => {
    if (user && studentId) {
      loadChatAndAssignments();
    }
  }, [user, studentId]);

  // Handle page visibility and focus to determine if notifications should be shown
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsChatActive(!document.hidden && document.hasFocus());
    };

    const handleFocus = () => setIsChatActive(true);
    const handleBlur = () => setIsChatActive(false);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Show notification for new messages
  const showMessageNotification = (message, senderName) => {
    if (!isChatActive && Notification.permission === 'granted') {
      const notification = new Notification(`New message from ${senderName}`, {
        body: message.length > 100 ? message.substring(0, 100) + '...' : message,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: `chat-${chat?.id}`,
        requireInteraction: false,
        silent: false
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      // Auto-close notification after 5 seconds
      setTimeout(() => {
        notification.close();
      }, 5000);
    }
  };

  // Monitor for new messages and show notifications
  useEffect(() => {
    if (messages.length > 0 && otherUser && user) {
      const latestMessage = messages[messages.length - 1];

      // Only show notification if the latest message is from the other user
      // and we're not currently active in the chat
      if (latestMessage.senderId !== user.uid && !isChatActive) {
        showMessageNotification(latestMessage.message, otherUser.name || otherUser.email || 'Someone');
      }
    }
  }, [messages, isChatActive, otherUser, user]);

  useEffect(() => {
    if (chat) {
      const unsubscribe = getChatMessages(chat.id, setMessages);
      const typingUnsubscribe = setupTypingListener();
      return () => {
        unsubscribe();
        typingUnsubscribe();
      };
    }
  }, [chat]);

  // Auto-mark messages as read when viewed
  useEffect(() => {
    if (chat && messages.length > 0 && user) {
      markUnreadMessagesAsRead();
    }
  }, [chat, messages, user]);

  const markUnreadMessagesAsRead = async () => {
    if (!chat || !user) return;

    try {
      // Get all messages from others in this chat
      const q = query(
        collection(db, COLLECTIONS.MESSAGES),
        where("chatId", "==", chat.id),
        where("senderId", "!=", user.uid)
      );

      const querySnapshot = await getDocs(q);

      // Mark each unread message as read
      const updatePromises = querySnapshot.docs
        .filter(doc => {
          const messageData = doc.data();
          const readBy = messageData.readBy || [];
          return !readBy.includes(user.uid);
        })
        .map(async (messageDoc) => {
          const messageData = messageDoc.data();
          const readBy = messageData.readBy || [];

          await updateDoc(messageDoc.ref, {
            readBy: [...readBy, user.uid],
            readAt: new Date()
          });
        });

      if (updatePromises.length > 0) {
        await Promise.all(updatePromises);
        console.log(`Marked ${updatePromises.length} messages as read`);
      }
    } catch (error) {
      console.error("Error marking messages as read:", error);
    }
  };

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, otherUserTyping]);

  useEffect(() => {
    return () => {
      // Cleanup typing status when component unmounts
      if (chat && user) {
        const typingDocRef = doc(db, "typing", chat.id);
        deleteDoc(typingDocRef).catch(error => console.error("Error cleaning up typing status:", error));
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [chat, user]);

  const loadChatAndAssignments = async () => {
    try {
      // Determine the other participant's ID and role
      let otherParticipantId = studentId;
      let otherParticipantRole = user.role === "tutor" ? "student" : "tutor";

      // Get or create chat session
      let chatSession = await getChatSession(
        user.role === "student" ? user.uid : otherParticipantId,
        user.role === "student" ? otherParticipantId : user.uid
      );

      if (!chatSession) {
        // Create chat session if it doesn't exist
        console.log("Creating new chat session");
        if (user.role === "student") {
          await createChatSession(user.uid, otherParticipantId);
          chatSession = await getChatSession(user.uid, otherParticipantId);
        } else {
          await createChatSession(otherParticipantId, user.uid);
          chatSession = await getChatSession(otherParticipantId, user.uid);
        }
      }

      if (!chatSession) {
        console.error("Failed to create or find chat session");
        return;
      }

      setChat(chatSession);

      // Get the other user's information for the header
      const otherUserData = await getUser(otherParticipantId);
      setOtherUser(otherUserData);

      // Note: Assignments are now handled by ChatLayout component
    } catch (error) {
      console.error("Error loading chat:", error);
    } finally {
      setLoading(false);
    }
  };

  const setupTypingListener = () => {
    if (!chat) return () => {};

    const typingDocRef = doc(db, "typing", chat.id);
    return onSnapshot(typingDocRef, (doc) => {
      if (doc.exists()) {
        const typingData = doc.data();
        // Check if the other user is typing
        const otherUserId = user.role === "tutor" ? chat.studentId : chat.tutorId;
        setOtherUserTyping(typingData[otherUserId] || false);
      } else {
        setOtherUserTyping(false);
      }
    });
  };

  const updateTypingStatus = async (isTyping) => {
    if (!chat) return;

    try {
      const typingDocRef = doc(db, "typing", chat.id);
      await setDoc(typingDocRef, {
        [user.uid]: isTyping
      }, { merge: true });
    } catch (error) {
      console.error("Error updating typing status:", error);
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setNewMessage(value);

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // If user is typing and wasn't before, set typing to true
    if (value.trim() && !isTyping) {
      setIsTyping(true);
      updateTypingStatus(true);
    }

    // Set timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      updateTypingStatus(false);
    }, 1000);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !chat) return;

    try {
      await sendMessage(chat.id, user.uid, newMessage.trim());
      setNewMessage("");
      
      // Clear typing status
      setIsTyping(false);
      updateTypingStatus(false);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const handleGradeAssignment = (assignment) => {
    setSelectedAssignmentForGrading(assignment);
    setGradeManagementOpen(true);
  };

  const handleGradeUpdated = () => {
    setGradeManagementOpen(false);
    setSelectedAssignmentForGrading(null);
    // The ChatLayout component will handle reloading assignments
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading chat...</div>;
  }

  if (!chat) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Chat not found</h2>
          <p className="text-gray-600">You don't have permission to access this chat.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavHeader title={`Chat with ${user.role === "tutor" ? "Student" : "Tutor"}`} showBranding={true} />

      <ChatLayout 
        currentUserId={user.uid} 
        otherUserId={studentId}
        onGradeAssignment={user.role === "tutor" ? handleGradeAssignment : undefined}
      >
        <div className="flex flex-col h-screen max-h-screen">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            {`Chat with ${user.role === "tutor" ? "Student" : "Tutor"}`}
          </h2>

          {/* Messages - Only this area scrolls */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth min-h-0">
          <AnimatePresence>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className={`flex ${message.senderId === user.uid ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                    message.senderId === user.uid
                      ? "bg-indigo-500 text-white"
                      : "bg-gray-200 text-gray-900"
                  }`}
                >
                  <p className="text-sm">{message.message}</p>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-xs opacity-70">
                      {message.timestamp ? new Date(message.timestamp?.toDate?.() || message.timestamp).toLocaleTimeString() : ''}
                    </p>
                    {message.senderId === user.uid && (
                      <div className="flex items-center ml-2">
                        {(message.readBy || []).length > 1 ? (
                          <div className="flex items-center text-xs opacity-70">
                            <CheckCheck className="w-3 h-3 text-gray-400" />
                            Read
                          </div>
                        ) : (
                          <div className="flex items-center text-xs opacity-50">
                            <Check className="w-3 h-3 text-gray-400" />
                            Sent
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {/* Typing Indicator */}
          {otherUserTyping && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="flex justify-start"
            >
              <div className="bg-gray-200 text-gray-900 px-4 py-2 rounded-lg">
                <div className="flex items-center space-x-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="bg-white border-t p-4 flex-shrink-0">
          <form onSubmit={handleSendMessage} className="flex space-x-2">
            <Input
              type="text"
              value={newMessage}
              onChange={handleInputChange}
              placeholder="Type your message..."
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={!newMessage.trim()}
              className="px-6"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span className="ml-2">Send</span>
            </Button>
          </form>
        </div>
      </div>
    </ChatLayout>

      {/* Grade Management Modal */}
      {gradeManagementOpen && selectedAssignmentForGrading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Grade Assignment</h2>
                <button
                  onClick={() => {
                    setGradeManagementOpen(false);
                    setSelectedAssignmentForGrading(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
              <GradeManagement
                assignment={selectedAssignmentForGrading}
                onGradeUpdated={handleGradeUpdated}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}