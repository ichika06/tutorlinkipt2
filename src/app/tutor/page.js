"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../../components/AuthContext";
import { getTutorRequests, updateRequestStatus, getUser, createChatSession } from "../../lib/firestore";
import { REQUEST_STATUS } from "../../lib/firestore";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "../../components/ui/button";
import { CheckCircle, XCircle, MessageCircle, User, Check, X } from "lucide-react";
import BackButton from "../../components/BackButton";
import NavHeader from "../../components/NavHeader";
import { Avatar, AvatarFallback, AvatarImage } from "../../components/ui/avatar";

export default function TutorHome() {
  const { user } = useAuth();
  const router = useRouter();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);

  useEffect(() => {
    if (user) {
      loadRequests();
    }
  }, [user]);

  const loadRequests = async () => {
    if (!user) return;

    try {
      const requestsData = await getTutorRequests(user.uid);

      // Get student details for each request
      const requestsWithStudents = await Promise.all(
        requestsData.map(async (request) => {
          const student = await getUser(request.studentId);
          return { ...request, student };
        })
      );

      setRequests(requestsWithStudents);
    } catch (error) {
      console.error("Error loading requests:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAction = async (requestId, action) => {
    setProcessing(requestId);
    try {
      const status = action === "approve" ? REQUEST_STATUS.APPROVED : REQUEST_STATUS.REJECTED;
      await updateRequestStatus(requestId, status);

      if (action === "approve") {
        // Create chat session for approved request
        const request = requests.find(r => r.id === requestId);
        if (request) {
          await createChatSession(request.studentId, user.uid);
        }
      }

      // Reload requests
      await loadRequests();
      alert(`Request ${action}d successfully!`);
    } catch (error) {
      console.error("Error updating request:", error);
      alert("Failed to update request. Please try again.");
    } finally {
      setProcessing(null);
    }
  };

  const startChat = (studentId) => {
    router.push(`/chat/${studentId}`);
  };

  if (loading) {
    return <div className="text-center py-8">Loading requests...</div>;
  }

  const pendingRequests = requests.filter(r => r.status === REQUEST_STATUS.PENDING);
  const approvedRequests = requests.filter(r => r.status === REQUEST_STATUS.APPROVED);

  return (
    <div className="min-h-screen bg-gray-50">
      <NavHeader title="Tutor Dashboard" showBranding={true} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="space-y-6">
          {/* Pending Requests */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Pending Student Requests</h2>

        {pendingRequests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No pending requests at the moment.
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {pendingRequests.map((request) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="border rounded-lg p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white font-semibold">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{request.student?.name}</h3>
                        <p className="text-sm text-gray-600">{request.student?.email}</p>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        onClick={() => handleRequestAction(request.id, "approve")}
                        disabled={processing === request.id}
                        variant="outline"
                        size="sm"
                        className="text-green-600 border-green-600 hover:bg-green-50"
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        {processing === request.id ? "Processing..." : <Check />}
                      </Button>
                      <Button
                        onClick={() => handleRequestAction(request.id, "reject")}
                        disabled={processing === request.id}
                        variant="outline"
                        size="sm"
                        className="text-red-600 border-red-600 hover:bg-red-50"
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        {processing === request.id ? "Processing..." : <X />}
                      </Button>
                    </div>
                  </div>

                  {request.message && (
                    <div className="mt-3 p-3 bg-gray-50 rounded">
                      <p className="text-sm text-gray-700">
                        <strong>Message:</strong> {request.message}
                      </p>
                    </div>
                  )}

                  <div className="mt-2 text-xs text-gray-500">
                    Requested on {new Date(request.createdAt?.toDate?.() || request.createdAt).toLocaleDateString()}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Approved Students */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Approved Students</h2>

        {approvedRequests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No approved students yet.
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {approvedRequests.map((request) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="border rounded-lg p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={request.student?.photoURL} alt={request.student?.name} />
                        <AvatarFallback className="bg-blue-500 text-white">
                          <User className="w-5 h-5" />
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-semibold text-gray-900">{request.student?.name}</h3>
                        <p className="text-sm text-gray-600">{request.student?.email}</p>
                      </div>
                    </div>
                    <Button
                      onClick={() => startChat(request.studentId)}
                      className="bg-blue-500 hover:bg-blue-600"
                    >
                      <MessageCircle className="w-4 h-4 mr-1" />
                      Start Chat
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
        </div>
      </div>
    </div>
  );
}
