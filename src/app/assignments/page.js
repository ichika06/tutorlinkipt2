"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/AuthContext";
import { useRouter } from "next/navigation";
import {
  getStudentAssignments,
  getTutorAssignments,
  getUser,
  updateAssignmentStatus
} from "@/lib/firestore";
import { ASSIGNMENT_STATUS } from "@/lib/firestore";
import NavHeader from "@/components/NavHeader";
import { motion, AnimatePresence } from "framer-motion";
import BookReader from "@/components/BookReader";
import GradeDisplay from "@/components/GradeDisplay";
import GradeManagement from "@/components/GradeManagement";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  useSortable
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ClipboardList,
  Calendar,
  User,
  BookOpen,
  CheckCircle,
  Clock,
  AlertCircle,
  GripVertical,
  Edit,
  Trash2,
  Award
} from "lucide-react";
import { Button } from "@/components/ui/button";

function SortableAssignment({ assignment, user, onStatusChange, onEdit, onDelete, onGrade }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: assignment.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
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

  const getStatusIcon = (status) => {
    switch (status) {
      case ASSIGNMENT_STATUS.COMPLETED:
        return <CheckCircle className="w-4 h-4" />;
      case ASSIGNMENT_STATUS.IN_PROGRESS:
        return <Clock className="w-4 h-4" />;
      case ASSIGNMENT_STATUS.ASSIGNED:
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <ClipboardList className="w-4 h-4" />;
    }
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: isDragging ? 0.5 : 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.2 }}
      className={`bg-white border rounded-lg p-4 hover:shadow-md transition-shadow ${
        isDragging ? 'shadow-lg rotate-2' : ''
      }`}
    >
      <div className="flex items-start space-x-4">
        {/* Drag Handle */}
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-1 hover:bg-gray-100 rounded"
        >
          <GripVertical className="w-4 h-4 text-gray-400" />
        </div>

        {/* Content */}
        <div className="flex-1">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-gray-900">{assignment.title}</h3>
            <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(assignment.status)}`}>
              {getStatusIcon(assignment.status)}
              <span>{assignment.status.replace('_', ' ')}</span>
            </div>
          </div>

          <p className="text-sm text-gray-600 mb-3">{assignment.description}</p>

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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-gray-500 mb-3">
            {assignment.dueDate && (
              <div className="flex items-center">
                <Calendar className="w-3 h-3 mr-1" />
                <span>Due: {new Date(assignment.dueDate.toDate ? assignment.dueDate.toDate() : assignment.dueDate).toLocaleDateString()}</span>
              </div>
      )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2">
            <select
              value={assignment.status}
              onChange={(e) => onStatusChange(assignment.id, e.target.value)}
              className="text-xs border rounded px-2 py-1 bg-white"
            >
              <option value={ASSIGNMENT_STATUS.ASSIGNED}>Assigned</option>
              <option value={ASSIGNMENT_STATUS.IN_PROGRESS}>In Progress</option>
              <option value={ASSIGNMENT_STATUS.COMPLETED}>Completed</option>
              <option value={ASSIGNMENT_STATUS.GRADED}>Graded</option>
            </select>


            {user?.role === "tutor" && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onGrade(assignment)}
                  className="h-6 px-2 text-blue-600 hover:text-blue-700"
                >
                  <Award className="w-3 h-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(assignment.id)}
                  className="h-6 px-2 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </>
      )}
          </div>

          {/* Grade Display for Students */}
          {user?.role === "student" && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <GradeDisplay
                assignment={assignment}
                studentId={user.uid}
                compact={true}
              />
            </div>
      )}
        </div>
      </div>
    </motion.div>
  );
}

export default function AssignmentsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [bookReaderOpen, setBookReaderOpen] = useState(false);
  const [selectedBookForReading, setSelectedBookForReading] = useState(null);
  const [gradeManagementOpen, setGradeManagementOpen] = useState(false);
  const [selectedAssignmentForGrading, setSelectedAssignmentForGrading] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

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
        // Students only see assignments assigned to them
        console.log("👨‍🎓 Loading assignments for student:", user.uid);
        assignmentData = await getStudentAssignments(user.uid);
      } else if (user.role === "tutor") {
        // Tutors only see assignments they created
        console.log("👨‍🏫 Loading assignments created by tutor:", user.uid);
        assignmentData = await getTutorAssignments(user.uid);

        // Additional verification: ensure all assignments are created by this tutor
        const invalidAssignments = assignmentData.filter(assignment => assignment.tutorId !== user.uid);
        if (invalidAssignments.length > 0) {
          console.warn("⚠️ Found assignments not created by this tutor:", invalidAssignments.length);
        }
      }

      console.log("Loaded assignments:", assignmentData.length, "assignments");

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

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setAssignments((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleReadBook = (book) => {
    setSelectedBookForReading(book);
    setBookReaderOpen(true);
  };

  const handleStatusChange = async (assignmentId, newStatus) => {
    try {
      await updateAssignmentStatus(assignmentId, newStatus);
      setAssignments(assignments.map(assignment =>
        assignment.id === assignmentId
          ? { ...assignment, status: newStatus }
          : assignment
      ));
    } catch (error) {
      console.error("Error updating assignment status:", error);
    }
  };

  const handleGrade = (assignment) => {
    setSelectedAssignmentForGrading(assignment);
    setGradeManagementOpen(true);
  };

  const handleEdit = (assignment) => {
    setEditingAssignment(assignment);
    // TODO: Open edit modal
  };

  const handleDelete = async (assignmentId) => {
    // Only allow tutors to delete assignments
    if (user?.role !== "tutor") {
      alert("Only tutors can delete assignments.");
      return;
    }

    if (confirm('Are you sure you want to delete this assignment?')) {
      try {
        // TODO: Implement delete assignment function
        setAssignments(assignments.filter(assignment => assignment.id !== assignmentId));
      } catch (error) {
        console.error("Error deleting assignment:", error);
      }
    }
  };

  const filteredAssignments = assignments.filter(assignment => {
    if (filter === 'all') return true;
    return assignment.status === filter;
  });

  const getStats = () => {
    const total = assignments.length;
    const completed = assignments.filter(a => a.status === ASSIGNMENT_STATUS.COMPLETED).length;
    const inProgress = assignments.filter(a => a.status === ASSIGNMENT_STATUS.IN_PROGRESS).length;
    const assigned = assignments.filter(a => a.status === ASSIGNMENT_STATUS.ASSIGNED).length;

    return { total, completed, inProgress, assigned };
  };

  const stats = getStats();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Loading assignments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavHeader title="Assignments" showBranding={true} />

      <div className="max-w-7xl mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Assignments & Tasks</h1>
          <p className="text-gray-600">Manage and organize your assignments with drag-and-drop functionality</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-lg shadow-md p-4 text-center"
          >
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-sm text-gray-600">Total</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="bg-white rounded-lg shadow-md p-4 text-center"
          >
            <div className="text-2xl font-bold text-blue-600">{stats.inProgress}</div>
            <div className="text-sm text-gray-600">In Progress</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="bg-white rounded-lg shadow-md p-4 text-center"
          >
            <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
            <div className="text-sm text-gray-600">Completed</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.3 }}
            className="bg-white rounded-lg shadow-md p-4 text-center"
          >
            <div className="text-2xl font-bold text-yellow-600">{stats.assigned}</div>
            <div className="text-sm text-gray-600">Assigned</div>
          </motion.div>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { key: 'all', label: 'All Assignments', count: stats.total },
            { key: ASSIGNMENT_STATUS.ASSIGNED, label: 'Assigned', count: stats.assigned },
            { key: ASSIGNMENT_STATUS.IN_PROGRESS, label: 'In Progress', count: stats.inProgress },
            { key: ASSIGNMENT_STATUS.COMPLETED, label: 'Completed', count: stats.completed },
          ].map((filterOption) => (
            <motion.button
              key={filterOption.key}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
              onClick={() => setFilter(filterOption.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === filterOption.key
                  ? 'bg-blue-100 text-blue-700 border-2 border-blue-300'
                  : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {filterOption.label} ({filterOption.count})
            </motion.button>
          ))}
        </div>

        {/* Assignments Grid */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <SortableContext items={filteredAssignments.map(a => a.id)} strategy={verticalListSortingStrategy}>
              <AnimatePresence>
                {filteredAssignments.map((assignment) => (
                  <SortableAssignment
                    key={assignment.id}
                    assignment={assignment}
                    user={user}
                    onStatusChange={handleStatusChange}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onGrade={handleGrade}
                  />
                ))}
              </AnimatePresence>
            </SortableContext>
          </div>
        </DndContext>

        {filteredAssignments.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="text-center py-12"
          >
            <ClipboardList className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No assignments found</h3>
            <p className="text-gray-600">
              {filter === 'all'
                ? "You don't have any assignments yet."
                : `No assignments with status "${filter}".`
              }
            </p>
          </motion.div>
      )}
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
                students={assignments
                  .filter(a => a.id === selectedAssignmentForGrading.id)
                  .map(a => a.student)
                  .filter(Boolean)
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
