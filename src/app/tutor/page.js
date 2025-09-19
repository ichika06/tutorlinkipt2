"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../../components/AuthContext";
import { getTutorRequests, updateRequestStatus, getUser, createChatSession, getTutorAssignments } from "../../lib/firestore";
import { REQUEST_STATUS, ASSIGNMENT_STATUS } from "../../lib/firestore";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { CheckCircle, XCircle, MessageCircle, User, Check, X, BookOpen, Calendar, Award, FileText, Clock, Play } from "lucide-react";
import BackButton from "../../components/BackButton";
import NavHeader from "../../components/NavHeader";
import { Avatar, AvatarFallback, AvatarImage } from "../../components/ui/avatar";
import GradeManagement from "../../components/GradeManagement";

export default function TutorHome() {
  const { user } = useAuth();
  const router = useRouter();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [gradeManagementOpen, setGradeManagementOpen] = useState(false);
  const [selectedAssignmentForGrading, setSelectedAssignmentForGrading] = useState(null);

  useEffect(() => {
    if (user) {
      loadRequests();
      loadAssignments();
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

  const loadAssignments = async () => {
    if (!user) return;

    try {
      const assignmentData = await getTutorAssignments(user.uid);
      
      // Get student details for each assignment
      const assignmentsWithStudents = await Promise.all(
        assignmentData.map(async (assignment) => {
          const student = await getUser(assignment.studentId);
          return { ...assignment, student };
        })
      );

      setAssignments(assignmentsWithStudents);
    } catch (error) {
      console.error("Error loading assignments:", error);
    }
  };

  const handleGrade = (assignment) => {
    setSelectedAssignmentForGrading(assignment);
    setGradeManagementOpen(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case ASSIGNMENT_STATUS.COMPLETED:
        return "bg-green-100 text-green-800";
      case ASSIGNMENT_STATUS.IN_PROGRESS:
        return "bg-blue-100 text-blue-800";
      case ASSIGNMENT_STATUS.ASSIGNED:
        return "bg-yellow-100 text-yellow-800";
      case ASSIGNMENT_STATUS.GRADED:
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case ASSIGNMENT_STATUS.COMPLETED:
        return <CheckCircle className="w-4 h-4" />;
      case ASSIGNMENT_STATUS.IN_PROGRESS:
        return <Clock className="w-4 h-4" />;
      case ASSIGNMENT_STATUS.ASSIGNED:
        return <Play className="w-4 h-4" />;
      case ASSIGNMENT_STATUS.GRADED:
        return <Award className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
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
          {/* My Assignments */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">My Assignments</h2>

            {assignments.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No assignments created yet. Create assignments from student chat pages.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence>
                  {assignments.map((assignment) => (
                    <motion.div
                      key={assignment.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.3 }}
                      className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-semibold text-gray-900">{assignment.title}</h3>
                        <Badge className={`flex items-center gap-1 ${getStatusColor(assignment.status)}`}>
                          {getStatusIcon(assignment.status)}
                          {assignment.status.replace("_", " ")}
                        </Badge>
                      </div>

                      <p className="text-sm text-gray-600 mb-3">{assignment.description}</p>

                      {/* Student Info */}
                      <div className="bg-gray-50 rounded-lg p-2 mb-3">
                        <div className="flex items-center space-x-2">
                          <Avatar className="w-6 h-6">
                            <AvatarImage src={assignment.student?.photoURL} alt={assignment.student?.name} />
                            <AvatarFallback className="bg-blue-500 text-white text-xs">
                              {assignment.student?.name?.charAt(0) || <User className="w-3 h-3" />}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-xs font-medium text-gray-900">{assignment.student?.name}</p>
                            <p className="text-xs text-gray-600">{assignment.student?.email}</p>
                          </div>
                        </div>
                      </div>

                      {/* Book Information */}
                      {assignment.bookData && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 mb-3">
                          <div className="flex items-start space-x-2">
                            {assignment.bookData.thumbnail && (
                              <img
                                src={assignment.bookData.thumbnail}
                                alt={assignment.bookData.title}
                                className="w-8 h-12 object-cover rounded shadow-sm"
                              />
                            )}
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900 text-xs mb-1">{assignment.bookData.title}</h4>
                              <p className="text-xs text-gray-600">
                                by {assignment.bookData.authors?.join(", ") || "Unknown Author"}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Assignment Metadata */}
                      <div className="text-xs text-gray-500 mb-3">
                        {assignment.dueDate && (
                          <div className="flex items-center mb-1">
                            <Calendar className="w-3 h-3 mr-1" />
                            <span>Due: {new Date(assignment.dueDate.toDate ? assignment.dueDate.toDate() : assignment.dueDate).toLocaleDateString()}</span>
                          </div>
                        )}
                        {assignment.createdAt && (
                          <div>Created: {new Date(assignment.createdAt.toDate ? assignment.createdAt.toDate() : assignment.createdAt).toLocaleDateString()}</div>
                        )}
                      </div>

                      {/* Answer Status Indicator */}
                      {assignment.studentAnswer ? (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-2 mb-3">
                          <div className="flex items-center gap-1">
                            <CheckCircle className="w-3 h-3 text-green-600" />
                            <p className="text-xs text-green-700 font-medium">Student Answered</p>
                          </div>
                          {assignment.studentAnswer.submittedAt && (
                            <p className="text-xs text-green-600">
                              {new Date(assignment.studentAnswer.submittedAt.toDate?.() || assignment.studentAnswer.submittedAt).toLocaleString()}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2 mb-3">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-yellow-600" />
                            <p className="text-xs text-yellow-700">Waiting for student answer</p>
                          </div>
                        </div>
                      )}

                      {/* Grade Status */}
                      {assignment.grade && (
                        <div className="bg-purple-50 border border-purple-200 rounded-lg p-2 mb-3">
                          <div className="flex items-center gap-1">
                            <Award className="w-3 h-3 text-purple-600" />
                            <p className="text-xs text-purple-700 font-medium">Graded: {assignment.grade.value}</p>
                          </div>
                          {assignment.grade.feedback && (
                            <p className="text-xs text-purple-600 mt-1">{assignment.grade.feedback}</p>
                          )}
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex space-x-2">
                        <Button
                          onClick={() => startChat(assignment.studentId)}
                          size="sm"
                          variant="outline"
                          className="flex-1"
                        >
                          <MessageCircle className="w-3 h-3 mr-1" />
                          Chat
                        </Button>
                        {assignment.studentAnswer && (
                          <Button
                            onClick={() => handleGrade(assignment)}
                            size="sm"
                            variant="outline"
                            className="flex-1"
                          >
                            <Award className="w-3 h-3 mr-1" />
                            Grade
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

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
                students={[selectedAssignmentForGrading.student].filter(Boolean)}
                onGradeUpdated={loadAssignments}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
