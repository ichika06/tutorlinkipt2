"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../../components/AuthContext";
import { getActiveTutors, createTutorRequest, getTutorRequests, getStudentRequests, getStudentAssignments, updateAssignmentStatus } from "../../lib/firestore";
import { REQUEST_STATUS, ASSIGNMENT_STATUS } from "../../lib/firestore";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Play, CheckCircle, User, Clock, BookOpen, Calendar } from "lucide-react";
import BackButton from "../../components/BackButton";
import NavHeader from "../../components/NavHeader";
import { Avatar, AvatarFallback, AvatarImage } from "../../components/ui/avatar";
import BookReader from "../../components/BookReader";

export default function StudentHome() {
  console.log("StudentHome component rendered");
  const { user } = useAuth();
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(null);
  const [message, setMessage] = useState("");
  const [myRequests, setMyRequests] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [bookReaderOpen, setBookReaderOpen] = useState(false);
  const [selectedBookForReading, setSelectedBookForReading] = useState(null);

  useEffect(() => {
    loadTutors();
    loadMyRequests();
    const unsubscribeAssignments = loadMyAssignments();
    
    return () => {
      if (unsubscribeAssignments) unsubscribeAssignments();
    };
  }, [user]);

  const loadTutors = async () => {
    try {
      console.log("Loading tutors...");
      const tutorsData = await getActiveTutors();
      console.log("Tutors loaded:", tutorsData);
      setTutors(tutorsData);
    } catch (error) {
      console.error("Error loading tutors:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadMyAssignments = () => {
    if (!user) return () => {};

    try {
      console.log("🎓 Setting up real-time assignment listener for student:", user.uid);

      const assignmentsQuery = query(
        collection(db, "assignments"),
        where("studentId", "==", user.uid)
      );

      const unsubscribe = onSnapshot(assignmentsQuery, (querySnapshot) => {
        const assignmentsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        console.log("📚 Real-time assignments update for student", user.uid + ":", assignmentsData.length, "assignments");

        // Sort by createdAt in descending order (most recent first)
        assignmentsData.sort((a, b) => {
          const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
          const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
          return bTime - aTime;
        });

        console.log("📚 Real-time assignments update:", assignmentsData);
        setAssignments(assignmentsData);
      });

      return unsubscribe;
    } catch (error) {
      console.error("Error setting up assignments listener:", error);
    }
  };

  const loadMyRequests = async () => {
    if (!user) return;
    try {
      // Load student's requests to tutors
      const studentRequests = await getStudentRequests(user.uid);
      setMyRequests(studentRequests);
    } catch (error) {
      console.error("Error loading requests:", error);
    }
  };

  const isRequestPending = (tutorId) => {
    // Check if student already has a pending request to this tutor
    return myRequests.some(request => 
      request.tutorId === tutorId && request.status === REQUEST_STATUS.PENDING
    );
  };

  const handleRequestTutor = async (tutorId) => {
    if (!user) return;

    setRequesting(tutorId);
    try {
      await createTutorRequest(user.uid, tutorId, message);
      alert("Request sent successfully!");
      setMessage("");
    } catch (error) {
      console.error("Error sending request:", error);
      alert("Failed to send request. Please try again.");
    } finally {
      setRequesting(null);
    }
  };

  const handleAssignmentStatusUpdate = async (assignmentId, status) => {
    try {
      await updateAssignmentStatus(assignmentId, status);
      // No need to reload - real-time listener will update automatically
    } catch (error) {
      console.error("Error updating assignment:", error);
      alert("Failed to update assignment status.");
    }
  };

  const handleReadBook = (book) => {
    setSelectedBookForReading(book);
    setBookReaderOpen(true);
  };

  if (loading) {
    return <div className="text-center py-8">Loading tutors...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavHeader title="Student Dashboard" showBranding={true} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="space-y-6">
          {/* My Assignments */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">My Assignments</h2>

        {assignments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No assignments yet. Start chatting with a tutor to receive assignments!
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {assignments.map((assignment) => (
                <motion.div
                  key={assignment.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="border rounded-lg p-4"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      {/* Selected Book Display */}
                      {assignment.bookData && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                          <div className="flex items-start space-x-3">
                            {assignment.bookData.thumbnail && (
                              <img
                                src={assignment.bookData.thumbnail}
                                alt={assignment.bookData.title}
                                className="w-12 h-16 object-cover rounded shadow-sm"
                              />
                            )}
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900 text-sm mb-1">{assignment.bookData.title}</h4>
                              <p className="text-xs text-gray-600 mb-2">
                                by {assignment.bookData.authors?.join(", ") || "Unknown Author"}
                              </p>
                              <button
                                onClick={() => handleReadBook(assignment.bookData)}
                                className="inline-flex items-center px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                              >
                                📖 Read Book
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      <h3 className="font-semibold text-gray-900">{assignment.title}</h3>
                      <p className="text-sm text-gray-600 mt-1">{assignment.description}</p>

                      {assignment.dueDate && (
                        <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Due: {new Date(assignment.dueDate.toDate?.() || assignment.dueDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${
                        assignment.status === ASSIGNMENT_STATUS.COMPLETED
                          ? "bg-green-100 text-green-800"
                          : assignment.status === ASSIGNMENT_STATUS.IN_PROGRESS
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {assignment.status === ASSIGNMENT_STATUS.COMPLETED ? (
                          <CheckCircle className="w-3 h-3" />
                        ) : assignment.status === ASSIGNMENT_STATUS.IN_PROGRESS ? (
                          <Clock className="w-3 h-3" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                        {assignment.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>

                  {assignment.status !== ASSIGNMENT_STATUS.COMPLETED && (
                    <div className="flex space-x-2 mt-3">
                      {assignment.status === ASSIGNMENT_STATUS.ASSIGNED && (
                        <Button
                          onClick={() => handleAssignmentStatusUpdate(assignment.id, ASSIGNMENT_STATUS.IN_PROGRESS)}
                          size="sm"
                          variant="outline"
                        >
                          <Play className="w-4 h-4 mr-1" />
                          Start Working
                        </Button>
                      )}
                      {assignment.status === ASSIGNMENT_STATUS.IN_PROGRESS && (
                        <Button
                          onClick={() => handleAssignmentStatusUpdate(assignment.id, ASSIGNMENT_STATUS.COMPLETED)}
                          size="sm"
                          variant="outline"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Mark Complete
                        </Button>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Find Active Tutors</h1>
        <p className="text-gray-600 mb-6">
          Browse available tutors and send them a request to start learning.
        </p>

        {tutors.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No active tutors available at the moment.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {tutors
                .filter(tutor => {
                  // Hide tutors that the student has already been accepted by
                  return !myRequests.some(request =>
                    request.tutorId === tutor.id && request.status === REQUEST_STATUS.APPROVED
                  );
                })
                .map((tutor) => (
                <motion.div
                  key={tutor.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center space-x-3 mb-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={tutor.photoURL} alt={tutor.name} />
                      <AvatarFallback className="bg-blue-500 text-white">
                        <User className="w-5 h-5" />
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold text-gray-900">{tutor.name}</h3>
                      <p className="text-sm text-gray-600">{tutor.subject}</p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-sm text-gray-700">
                      <strong>Experience:</strong> {tutor.experience || "Not specified"}
                    </p>
                    <p className="text-sm text-gray-700">
                      <strong>Subject:</strong> {tutor.subject}
                    </p>
                  </div>

                  {isRequestPending(tutor.id) ? (
                    <Button
                      disabled
                      className="w-full"
                      variant="secondary"
                    >
                      Request Pending
                    </Button>
                  ) : (
                    <div className="space-y-2">
                      <Input
                        placeholder="Optional message to tutor..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="resize-none"
                      />
                      <Button
                        onClick={() => handleRequestTutor(tutor.id)}
                        disabled={requesting === tutor.id}
                        className="w-full"
                      >
                        {requesting === tutor.id ? "Sending..." : "Request Tutor"}
                      </Button>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
        </div>
      </div>

      {/* Book Reader Modal */}
      <BookReader
        book={selectedBookForReading}
        isOpen={bookReaderOpen}
        onClose={() => {
          setBookReaderOpen(false);
          setSelectedBookForReading(null);
        }}
      />
    </div>
  );
}
