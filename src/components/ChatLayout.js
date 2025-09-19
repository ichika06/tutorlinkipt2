"use client";

import { useState, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { useParams } from "next/navigation";
import { getStudentAssignments, updateAssignmentStatus, createAssignment, submitAssignmentAnswer, getAssignmentsByTutorAndStudent } from "../lib/firestore";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../lib/firebase";
import { ASSIGNMENT_STATUS } from "../lib/firestore";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { CheckCircle, Clock, Play, Search, BookOpen, Plus, X, Loader2, FileText, Award } from "lucide-react";
import { searchBooks, formatBookData } from "../lib/googleBooks";
import BookReader from "./BookReader";
import AssignmentAnswerModal from "./AssignmentAnswerModal";
import GradeManagement from "./GradeManagement";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "./ui/resizable";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";

export default function ChatLayout({ children }) {
  const { user } = useAuth();
  const params = useParams();
  const studentId = params.studentId;
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBookSearch, setShowBookSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDescription, setAssignmentDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [creatingAssignment, setCreatingAssignment] = useState(false);
  const [bookReaderOpen, setBookReaderOpen] = useState(false);
  const [selectedBookForReading, setSelectedBookForReading] = useState(null);
  const [answerModalOpen, setAnswerModalOpen] = useState(false);
  const [selectedAssignmentForAnswer, setSelectedAssignmentForAnswer] = useState(null);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [selectedAssignmentForGrading, setSelectedAssignmentForGrading] = useState(null);

  useEffect(() => {
    if (user && studentId) {
      const unsubscribe = loadAssignments();
      return () => {
        if (typeof unsubscribe === 'function') {
          unsubscribe();
        }
      };
    }
  }, [user, studentId]);

  const loadAssignments = () => {
    // Guard clause for missing dependencies
    if (!user || !studentId) {
      setLoading(false);
      return () => {};
    }

    try {
      // Determine which student's assignments to load
      const targetStudentId = user.role === "student" ? user.uid : studentId;
      console.log("💬 ChatLayout loading assignments for student:", targetStudentId, "(user role:", user.role + ")");

      // Set up real-time listener for assignments - FILTERED BY CURRENT CHAT TEACHER
      let assignmentsQuery;

      if (user.role === "student") {
        // Students see assignments from the current tutor they're chatting with
        console.log("🔒 STUDENT FILTER: Only showing assignments from tutor", studentId);
        assignmentsQuery = query(
          collection(db, "assignments"),
          where("studentId", "==", targetStudentId),
          where("tutorId", "==", studentId) // Filter by current chat tutor
        );
      } else if (user.role === "tutor") {
        // Tutors only see assignments they created for this student
        console.log("🔒 SECURITY: Tutor", user.uid, "only seeing their assignments for student", targetStudentId);
        assignmentsQuery = query(
          collection(db, "assignments"),
          where("studentId", "==", targetStudentId),
          where("tutorId", "==", user.uid)
        );
      }

      const unsubscribe = onSnapshot(assignmentsQuery, (querySnapshot) => {
        const assignmentsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        console.log("💬 ChatLayout received", assignmentsData.length, "assignments for student", targetStudentId, "from current chat teacher");

        // Additional security check for tutors
        if (user.role === "tutor") {
          const unauthorizedAssignments = assignmentsData.filter(assignment => assignment.tutorId !== user.uid);
          if (unauthorizedAssignments.length > 0) {
            console.warn("🚨 SECURITY ALERT: Tutor", user.uid, "received", unauthorizedAssignments.length, "assignments from other tutors!");
          }
        }

        // For students, verify assignments are from the current chat tutor
        if (user.role === "student") {
          const wrongTutorAssignments = assignmentsData.filter(assignment => assignment.tutorId !== studentId);
          if (wrongTutorAssignments.length > 0) {
            console.warn("🚨 FILTER ALERT: Student received", wrongTutorAssignments.length, "assignments from wrong tutor!");
          }
        }

        // Sort by createdAt in descending order (most recent first)
        assignmentsData.sort((a, b) => {
          const aTime = a.createdAt ? (a.createdAt?.toDate?.() || new Date(a.createdAt)) : new Date(0);
          const bTime = b.createdAt ? (b.createdAt?.toDate?.() || new Date(b.createdAt)) : new Date(0);
          return bTime - aTime;
        });

        setAssignments(assignmentsData);
        setLoading(false);
      });

      // Return unsubscribe function for cleanup
      return unsubscribe;
    } catch (error) {
      console.error("Error setting up assignments listener:", error);
      setLoading(false);
      return () => {}; // Return empty cleanup function on error
    }
  };

  const handleStatusChange = async (assignmentId, status) => {
    try {
      await updateAssignmentStatus(assignmentId, status);
      // No need to reload - real-time listener will update automatically
    } catch (error) {
      console.error("Error updating assignment:", error);
    }
  };

  const handleBookSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    try {
      const books = await searchBooks(searchQuery);
      const formattedBooks = books.map(formatBookData);
      setSearchResults(formattedBooks);
    } catch (error) {
      console.error("Error searching books:", error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleBookSelect = (book) => {
    setSelectedBook(book);
    // Don't auto-populate title and description - let tutor provide them
    setShowBookSearch(false);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!assignmentTitle.trim() || !user || !studentId) return;

    setCreatingAssignment(true);
    try {
      const assignmentData = {
        title: assignmentTitle,
        description: assignmentDescription,
        bookData: selectedBook, // Store full book data
        dueDate: dueDate ? new Date(dueDate) : null,
        createdAt: new Date()
      };

      await createAssignment(user.uid, studentId, assignmentData);

      // Reset form
      setSelectedBook(null);
      setAssignmentTitle("");
      setAssignmentDescription("");
      setDueDate("");
      setShowBookSearch(false);

      console.log("📚 Assignment created successfully for student:", studentId);
    } catch (error) {
      console.error("Error creating assignment:", error);
    } finally {
      setCreatingAssignment(false);
    }
  };

  const resetAssignmentForm = () => {
    setSelectedBook(null);
    setAssignmentTitle("");
    setAssignmentDescription("");
    setDueDate("");
    setShowBookSearch(false);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleReadBook = (book) => {
    setSelectedBookForReading(book);
    setBookReaderOpen(true);
  };

  const handleAnswerAssignment = (assignment) => {
    setSelectedAssignmentForAnswer(assignment);
    setAnswerModalOpen(true);
  };

  const handleGradeAssignment = (assignment) => {
    setSelectedAssignmentForGrading(assignment);
    setGradeModalOpen(true);
  };

  const handleGradeUpdated = () => {
    setGradeModalOpen(false);
    setSelectedAssignmentForGrading(null);
    // Real-time listener will automatically update the assignment
  };

  const handleSubmitAnswer = async (answerData) => {
    try {
      setSubmittingAnswer(true);
      await submitAssignmentAnswer(selectedAssignmentForAnswer.id, answerData);
      setAnswerModalOpen(false);
      setSelectedAssignmentForAnswer(null);
      // Real-time listener will automatically update the assignment
    } catch (error) {
      console.error("Error submitting assignment answer:", error);
      alert("Failed to submit answer. Please try again.");
    } finally {
      setSubmittingAnswer(false);
    }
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
        return <CheckCircle className="w-3 h-3" />;
      case ASSIGNMENT_STATUS.IN_PROGRESS:
        return <Clock className="w-3 h-3" />;
      case ASSIGNMENT_STATUS.ASSIGNED:
        return <Play className="w-3 h-3" />;
      case ASSIGNMENT_STATUS.GRADED:
        return <Award className="w-3 h-3" />;
      default:
        return <FileText className="w-3 h-3" />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <ResizablePanelGroup direction="horizontal" className="min-h-screen">
        {/* Left: Assignments/Tasks */}
        <ResizablePanel defaultSize={30} minSize={20} maxSize={50}>
          <aside className="h-full bg-white border-r shadow-sm">
            <div className="p-4 border-b">
              <h2 className="font-bold text-gray-900">Assignments & Progress</h2>
            </div>

            <div className="p-4 h-full overflow-y-auto">
              {user.role === "tutor" ? (
                <>
                  {/* Book Search and Assignment Creation */}
                  <div className="mb-4">
                    <Button
                      onClick={() => setShowBookSearch(!showBookSearch)}
                      className="w-full mb-3"
                      variant="outline"
                    >
                      <BookOpen className="w-4 h-4 mr-2" />
                      {showBookSearch ? "Cancel" : "Search Books & Create Assignment"}
                    </Button>

                    {showBookSearch && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="border rounded-lg p-4 mb-4 bg-gray-50"
                      >
                        {/* Book Search Form */}
                        <form onSubmit={handleBookSearch} className="mb-4">
                          <div className="flex gap-2">
                            <Input
                              type="text"
                              placeholder="Search for books..."
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              className="flex-1"
                            />
                            <Button type="submit" disabled={searching}>
                              {searching ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Search className="w-4 h-4" />
                              )}
                            </Button>
                          </div>
                        </form>

                        {/* Search Results */}
                        {searchResults.length > 0 && (
                          <div className="mb-4 max-h-40 overflow-y-auto">
                            <h4 className="font-medium text-sm mb-2">Search Results:</h4>
                            <div className="space-y-2">
                              {searchResults.map((book, index) => (
                                <div
                                  key={index}
                                  onClick={() => handleBookSelect(book)}
                                  className="p-2 border rounded cursor-pointer hover:bg-gray-100 transition-colors"
                                >
                                  <h5 className="font-medium text-sm">{book.title}</h5>
                                  <p className="text-xs text-gray-600">
                                    {book.authors?.join(", ") || "Unknown Author"}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Selected Book Display */}
                        <div className="mb-4">
                          <h4 className="font-medium text-sm mb-2">Selected Book</h4>
                          {selectedBook ? (
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                              <div className="flex items-start space-x-3">
                                {selectedBook.thumbnail && (
                                  <img
                                    src={selectedBook.thumbnail}
                                    alt={selectedBook.title}
                                    className="w-12 h-16 object-cover rounded shadow-sm"
                                  />
                                )}
                                <div className="flex-1">
                                  <h5 className="font-medium text-gray-900 text-sm">{selectedBook.title}</h5>
                                  <p className="text-xs text-gray-600 mb-2">
                                    by {selectedBook.authors?.join(", ") || "Unknown Author"}
                                  </p>
                                  <button
                                    onClick={() => handleReadBook(selectedBook)}
                                    className="inline-flex items-center px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                                  >
                                    📖 Read Book
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-center">
                              <p className="text-sm text-gray-500">No Book Provided</p>
                            </div>
                          )}
                        </div>

                        {/* Assignment Creation Form */}
                        <form onSubmit={handleCreateAssignment}>
                          <div className="space-y-3">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                Assignment Title
                              </label>
                              <Input
                                type="text"
                                placeholder="Enter assignment title..."
                                value={assignmentTitle}
                                onChange={(e) => setAssignmentTitle(e.target.value)}
                                required
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                Assignment Description
                              </label>
                              <Textarea
                                placeholder="Enter assignment description..."
                                value={assignmentDescription}
                                onChange={(e) => setAssignmentDescription(e.target.value)}
                                rows={3}
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                Due Date (Optional)
                              </label>
                              <Input
                                type="date"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                              />
                            </div>

                            <div className="flex gap-2 pt-2">
                              <Button
                                type="submit"
                                disabled={creatingAssignment}
                                className="flex-1"
                              >
                                {creatingAssignment ? (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                    Creating...
                                  </>
                                ) : (
                                  <>
                                    <Plus className="w-4 h-4 mr-2" />
                                    Create Assignment
                                  </>
                                )}
                              </Button>
                              <Button
                                type="button"
                                onClick={resetAssignmentForm}
                                variant="outline"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </form>
                      </motion.div>
                    )}
                  </div>

                  {loading ? (
                    <div className="text-center py-4">Loading assignments...</div>
                  ) : assignments.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p>No assignments yet.</p>
                      <p className="text-sm mt-2">Create assignments from your dashboard.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <AnimatePresence>
                        {assignments.map((assignment) => (
                          <motion.div
                            key={assignment.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.3 }}
                            className="border rounded-lg p-3 cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => handleGradeAssignment(assignment)}
                          >
                            <h3 className="font-semibold text-sm text-gray-900 mb-2">
                              {assignment.title}
                            </h3>
                            <p className="text-xs text-gray-600 mb-3">
                              {assignment.description}
                            </p>

                            {/* Selected Book Display */}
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

                            <div className="flex items-center justify-between mb-2">
                              <span className={`text-xs px-2 py-1 rounded flex items-center gap-1 ${
                                assignment.status === ASSIGNMENT_STATUS.COMPLETED
                                  ? "bg-green-100 text-green-800"
                                  : assignment.status === ASSIGNMENT_STATUS.IN_PROGRESS
                                  ? "bg-yellow-100 text-yellow-800"
                                  : "bg-gray-100 text-gray-800"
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

                            <div className="flex space-x-1">
                              
                              {assignment.status !== ASSIGNMENT_STATUS.IN_PROGRESS && (
                                <Button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStatusChange(assignment.id, ASSIGNMENT_STATUS.IN_PROGRESS);
                                  }}
                                  size="sm"
                                  variant="outline"
                                  className="text-xs"
                                >
                                  <Play className="w-3 h-3 mr-1" />
                                  In Progress
                                </Button>
                              )}
                              {assignment.status !== ASSIGNMENT_STATUS.COMPLETED && (
                                <Button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStatusChange(assignment.id, ASSIGNMENT_STATUS.COMPLETED);
                                  }}
                                  size="sm"
                                  variant="outline"
                                  className="text-xs"
                                >
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Complete
                                </Button>
                              )}
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </>
              ) : (
                // Student view
                <>
                  {loading ? (
                    <div className="text-center py-4">Loading assignments...</div>
                  ) : assignments.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p>No assignments yet.</p>
                      <p className="text-sm mt-2">Your tutor will assign tasks here.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <AnimatePresence>
                        {assignments.map((assignment) => (
                          <motion.div
                            key={assignment.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.3 }}
                            className="border rounded-lg p-3 cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => handleAnswerAssignment(assignment)}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <h3 className="font-semibold text-sm text-gray-900">
                                {assignment.title}
                              </h3>
                              <Badge className={`flex items-center gap-1 ${getStatusColor(assignment.status)}`}>
                                {getStatusIcon(assignment.status)}
                                {assignment.status.replace("_", " ")}
                              </Badge>
                            </div>
                            
                            <p className="text-xs text-gray-600 mb-3">
                              {assignment.description}
                            </p>

                            {/* Selected Book Display */}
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
                                    <p className="text-xs text-gray-600 mb-1">
                                      by {assignment.bookData.authors?.join(", ") || "Unknown Author"}
                                    </p>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleReadBook(assignment.bookData);
                                      }}
                                      className="inline-flex items-center px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                                    >
                                      📖 Read
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Student Answer Status */}
                            {assignment.studentAnswer && (
                              <div className="bg-green-50 border border-green-200 rounded-lg p-2 mb-2">
                                <p className="text-xs text-green-700 font-medium">✓ Answer Submitted</p>
                                {assignment.studentAnswer.submittedAt && (
                                  <p className="text-xs text-green-600">
                                    {new Date(assignment.studentAnswer.submittedAt.toDate?.() || assignment.studentAnswer.submittedAt).toLocaleString()}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Grade Display */}
                            {assignment.grade && (
                              <div className="bg-purple-50 border border-purple-200 rounded-lg p-2 mb-2">
                                <div className="flex items-center gap-2">
                                  <Award className="w-3 h-3 text-purple-600" />
                                  <span className="text-xs font-medium text-purple-700">Grade: {assignment.grade.value}</span>
                                </div>
                                {assignment.grade.feedback && (
                                  <p className="text-xs text-purple-600 mt-1">{assignment.grade.feedback}</p>
                                )}
                              </div>
                            )}

                            <div className="flex items-center justify-between">
                              <p className="text-xs text-gray-400">Click to answer</p>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </>
              )}
            </div>
          </aside>
        </ResizablePanel>

        <ResizableHandle withHandle />

        {/* Right: Chat Box */}
        <ResizablePanel defaultSize={70}>
          <section className="flex flex-col h-full min-h-screen">
            {children}
          </section>
        </ResizablePanel>
      </ResizablePanelGroup>

      {/* Book Reader Modal */}
      <BookReader
        book={selectedBookForReading}
        isOpen={bookReaderOpen}
        onClose={() => {
          setBookReaderOpen(false);
          setSelectedBookForReading(null);
        }}
      />

      {/* Assignment Answer Modal */}
      <AssignmentAnswerModal
        assignment={selectedAssignmentForAnswer}
        isOpen={answerModalOpen}
        onClose={() => {
          setAnswerModalOpen(false);
          setSelectedAssignmentForAnswer(null);
        }}
        onSubmit={handleSubmitAnswer}
        submitting={submittingAnswer}
      />

      {/* Grade Management Modal */}
      <Dialog open={gradeModalOpen} onOpenChange={setGradeModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Grade Assignment</DialogTitle>
          </DialogHeader>
          {selectedAssignmentForGrading && (
            <GradeManagement
              assignment={selectedAssignmentForGrading}
              onGradeUpdated={handleGradeUpdated}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Assignment Answer Modal */}
      <AssignmentAnswerModal
        assignment={selectedAssignmentForAnswer}
        isOpen={answerModalOpen}
        onClose={() => {
          setAnswerModalOpen(false);
          setSelectedAssignmentForAnswer(null);
        }}
        onSubmit={handleSubmitAnswer}
        isSubmitting={submittingAnswer}
      />
    </div>
  );
}
