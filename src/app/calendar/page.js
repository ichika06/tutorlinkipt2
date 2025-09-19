"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/AuthContext";
import { useRouter } from "next/navigation";
import {
  getStudentAssignments,
  getTutorAssignments,
  getUser
} from "@/lib/firestore";
import { ASSIGNMENT_STATUS } from "@/lib/firestore";
import NavHeader from "@/components/NavHeader";
import { motion } from "framer-motion";
import { Calendar as CalendarIcon, Clock, BookOpen, User, AlertCircle } from "lucide-react";
import BookReader from "@/components/BookReader";

export default function CalendarPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookReaderOpen, setBookReaderOpen] = useState(false);
  const [selectedBookForReading, setSelectedBookForReading] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());

  useEffect(() => {
    if (user) {
      loadAssignments();
    }
  }, [user]);

  const loadAssignments = async () => {
    if (!user) return;

    try {
      let assignmentData = [];

      if (user.role === "student") {
        assignmentData = await getStudentAssignments(user.uid);
      } else if (user.role === "tutor") {
        assignmentData = await getTutorAssignments(user.uid);

        // Additional verification: ensure all assignments are created by this tutor
        const invalidAssignments = assignmentData.filter(assignment => assignment.tutorId !== user.uid);
        if (invalidAssignments.length > 0) {
          console.warn("⚠️ Calendar: Found assignments not created by this tutor:", invalidAssignments.length);
        }
      }

      // Get additional details for each assignment
      const assignmentsWithDetails = await Promise.all(
        assignmentData.map(async (assignment) => {
          const studentUser = await getUser(assignment.studentId);
          const tutorUser = await getUser(assignment.tutorId);

          return {
            ...assignment,
            student: studentUser,
            tutor: tutorUser,
          };
        })
      );

      setAssignments(assignmentsWithDetails);
    } catch (error) {
      console.error("Error loading assignments:", error);
    } finally {
      setLoading(false);
    }
  };

  const getAssignmentsForDate = (date) => {
    return assignments.filter(assignment => {
      if (!assignment.dueDate) return false;
      const dueDate = new Date(assignment.dueDate.toDate ? assignment.dueDate.toDate() : assignment.dueDate);
      return dueDate.toDateString() === date.toDateString();
    });
  };

  const getUpcomingAssignments = () => {
    const today = new Date();
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);

    return assignments
      .filter(assignment => {
        if (!assignment.dueDate) return false;
        const dueDate = new Date(assignment.dueDate.toDate ? assignment.dueDate.toDate() : assignment.dueDate);
        return dueDate >= today && dueDate <= nextWeek;
      })
      .sort((a, b) => {
        if (!a.dueDate || !b.dueDate) return 0;
        const dateA = new Date(a.dueDate.toDate ? a.dueDate.toDate() : a.dueDate);
        const dateB = new Date(b.dueDate.toDate ? b.dueDate.toDate() : b.dueDate);
        return dateA - dateB;
      });
  };

  const getOverdueAssignments = () => {
    const today = new Date();
    return assignments.filter(assignment => {
      if (!assignment.dueDate || assignment.status === ASSIGNMENT_STATUS.COMPLETED) return false;
      const dueDate = new Date(assignment.dueDate.toDate ? assignment.dueDate.toDate() : assignment.dueDate);
      return dueDate < today;
    });
  };

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date.toDate ? date.toDate() : date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case ASSIGNMENT_STATUS.COMPLETED:
        return "bg-green-100 text-green-800 border-green-200";
      case ASSIGNMENT_STATUS.IN_PROGRESS:
        return "bg-blue-100 text-blue-800 border-blue-200";
      case ASSIGNMENT_STATUS.ASSIGNED:
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const handleReadBook = (book) => {
    setSelectedBookForReading(book);
    setBookReaderOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Loading calendar...</p>
        </div>
      </div>
    );
  }

  const upcomingAssignments = getUpcomingAssignments();
  const overdueAssignments = getOverdueAssignments();

  return (
    <div className="min-h-screen bg-gray-50">
      <NavHeader title="Calendar" showBranding={true} />

      <div className="max-w-7xl mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Assignment Calendar</h1>
          <p className="text-gray-600">Track your assignment due dates and stay organized</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-lg shadow-md p-6"
          >
            <div className="flex items-center">
              <div className="bg-blue-100 p-3 rounded-full">
                <CalendarIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Upcoming</h3>
                <p className="text-2xl font-bold text-blue-600">{upcomingAssignments.length}</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="bg-white rounded-lg shadow-md p-6"
          >
            <div className="flex items-center">
              <div className="bg-red-100 p-3 rounded-full">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Overdue</h3>
                <p className="text-2xl font-bold text-red-600">{overdueAssignments.length}</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="bg-white rounded-lg shadow-md p-6"
          >
            <div className="flex items-center">
              <div className="bg-green-100 p-3 rounded-full">
                <BookOpen className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Total</h3>
                <p className="text-2xl font-bold text-green-600">{assignments.length}</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upcoming Assignments */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-lg shadow-md p-6"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2 text-blue-600" />
              Upcoming This Week
            </h2>

            {upcomingAssignments.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No upcoming assignments this week</p>
            ) : (
              <div className="space-y-4">
                {upcomingAssignments.map((assignment, index) => (
                  <motion.div
                    key={assignment.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                    className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">{assignment.title}</h3>
                        <p className="text-sm text-gray-600 mb-2">{assignment.description}</p>

                        {/* Selected Book Display */}
                        {assignment.bookData && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 mb-2">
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
                                <p className="text-xs text-gray-600 mb-1">
                                  by {assignment.bookData.authors?.join(", ") || "Unknown Author"}
                                </p>
                                <button
                                  onClick={() => handleReadBook(assignment.bookData)}
                                  className="inline-flex items-center px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                                >
                                  📖 Read
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <span className="flex items-center">
                            <User className="w-3 h-3 mr-1" />
                            {user.role === "student" ? assignment.tutor?.name : assignment.student?.name}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className={`inline-block px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(assignment.status)}`}>
                          {assignment.status.replace('_', ' ')}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Due: {formatDate(assignment.dueDate)}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Overdue Assignments */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-lg shadow-md p-6"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
              <AlertCircle className="w-5 h-5 mr-2 text-red-600" />
              Overdue Assignments
            </h2>

            {overdueAssignments.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No overdue assignments</p>
            ) : (
              <div className="space-y-4">
                {overdueAssignments.map((assignment, index) => (
                  <motion.div
                    key={assignment.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                    className="border border-red-200 rounded-lg p-4 bg-red-50"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">{assignment.title}</h3>
                        <p className="text-sm text-gray-600 mb-2">{assignment.description}</p>

                        {/* Selected Book Display */}
                        {assignment.bookData && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 mb-2">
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
                                <p className="text-xs text-gray-600 mb-1">
                                  by {assignment.bookData.authors?.join(", ") || "Unknown Author"}
                                </p>
                                <button
                                  onClick={() => handleReadBook(assignment.bookData)}
                                  className="inline-flex items-center px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                                >
                                  📖 Read
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <span className="flex items-center">
                            <User className="w-3 h-3 mr-1" />
                            {user.role === "student" ? assignment.tutor?.name : assignment.student?.name}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="inline-block px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
                          OVERDUE
                        </div>
                        <p className="text-xs text-red-600 mt-1 font-medium">
                          Was due: {formatDate(assignment.dueDate)}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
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