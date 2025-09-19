"use client";

import { useState, useEffect } from "react";
import { Edit, Users, Award, BookOpen, Calendar, MessageSquare } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { getAssignmentGrades, updateGrade, createGrade, getGrade } from "../lib/firestore";
import { GRADE_TYPES } from "../lib/firestore";
import GradeInput from "./GradeInput";

export default function GradeManagement({ assignment, students }) {
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingGrade, setEditingGrade] = useState(null);
  const [showGradeInput, setShowGradeInput] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [inlineEditing, setInlineEditing] = useState(null);
  const [editFormData, setEditFormData] = useState({
    gradeValue: "",
    feedback: ""
  });

  useEffect(() => {
    if (assignment) {
      loadGrades();
    }
  }, [assignment]);

  const loadGrades = async () => {
    try {
      setLoading(true);
      const assignmentGrades = await getAssignmentGrades(assignment.id);
      setGrades(assignmentGrades);
    } catch (error) {
      console.error("Error loading grades:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGradeSubmit = async (gradeData) => {
    try {
      const existingGrade = grades.find(g => g.studentId === gradeData.studentId);
      if (existingGrade) {
        await updateGrade(existingGrade.id, gradeData);
      } else {
        await createGrade(gradeData.assignmentId, gradeData.studentId, gradeData.tutorId, gradeData);
      }
      await loadGrades();
      setShowGradeInput(false);
      setSelectedStudent(null);
    } catch (error) {
      console.error("Error saving grade:", error);
    }
  };

  const startInlineEdit = (grade, student) => {
    setInlineEditing(student.id);
    setEditFormData({
      gradeValue: grade?.gradeValue || "",
      feedback: grade?.feedback || ""
    });
  };

  const saveInlineEdit = async (studentId) => {
    try {
      const existingGrade = grades.find(g => g.studentId === studentId);
      const gradeData = {
        gradeType: existingGrade?.gradeType || GRADE_TYPES.PERCENTAGE,
        gradeValue: editFormData.gradeValue,
        feedback: editFormData.feedback,
        maxPoints: existingGrade?.maxPoints || 100
      };

      if (existingGrade) {
        await updateGrade(existingGrade.id, gradeData);
      } else {
        await createGrade(assignment.id, studentId, assignment.tutorId, gradeData);
      }
      await loadGrades();
      setInlineEditing(null);
    } catch (error) {
      console.error("Error saving grade:", error);
    }
  };

  const cancelInlineEdit = () => {
    setInlineEditing(null);
    setEditFormData({ gradeValue: "", feedback: "" });
  };

  const getGradeColor = (gradeValue, gradeType) => {
    if (!gradeValue) return "bg-gray-100 text-gray-800";

    switch (gradeType) {
      case GRADE_TYPES.PERCENTAGE:
        const percentage = parseFloat(gradeValue);
        if (percentage >= 90) return "bg-green-100 text-green-800";
        if (percentage >= 80) return "bg-blue-100 text-blue-800";
        if (percentage >= 70) return "bg-yellow-100 text-yellow-800";
        return "bg-red-100 text-red-800";

      case GRADE_TYPES.LETTER:
        if (['A', 'A+'].includes(gradeValue.toUpperCase())) return "bg-green-100 text-green-800";
        if (['B', 'B+', 'B-'].includes(gradeValue.toUpperCase())) return "bg-blue-100 text-blue-800";
        if (['C', 'C+', 'C-'].includes(gradeValue.toUpperCase())) return "bg-yellow-100 text-yellow-800";
        return "bg-red-100 text-red-800";

      case GRADE_TYPES.POINTS:
        return "bg-blue-100 text-blue-800";

      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatGradeDisplay = (gradeValue, gradeType, maxPoints) => {
    if (!gradeValue) return "Not graded";

    let earned = 0;
    let total = maxPoints || 100;

    switch (gradeType) {
      case GRADE_TYPES.PERCENTAGE:
        earned = Math.round((parseFloat(gradeValue) / 100) * total);
        return `${earned}/${total}`;
      case GRADE_TYPES.POINTS:
        return maxPoints ? `${gradeValue}/${maxPoints}` : `${gradeValue}/${total}`;
      case GRADE_TYPES.LETTER:
        // Convert letter grades to points
        const letter = gradeValue.toUpperCase();
        if (['A+', 'A'].includes(letter)) earned = total;
        else if (['A-'].includes(letter)) earned = Math.round(total * 0.93);
        else if (['B+'].includes(letter)) earned = Math.round(total * 0.87);
        else if (['B'].includes(letter)) earned = Math.round(total * 0.83);
        else if (['B-'].includes(letter)) earned = Math.round(total * 0.80);
        else if (['C+'].includes(letter)) earned = Math.round(total * 0.77);
        else if (['C'].includes(letter)) earned = Math.round(total * 0.73);
        else if (['C-'].includes(letter)) earned = Math.round(total * 0.70);
        else if (['D+'].includes(letter)) earned = Math.round(total * 0.67);
        else if (['D'].includes(letter)) earned = Math.round(total * 0.63);
        else if (['D-'].includes(letter)) earned = Math.round(total * 0.60);
        else earned = 0;
        return `${earned}/${total}`;
      default:
        return `${gradeValue}/${total}`;
    }
  };

  const getStudentName = (studentId) => {
    const student = students?.find(s => s.id === studentId);
    return student ? `${student.firstName} ${student.lastName}` : "Unknown Student";
  };

  const getStudentEmail = (studentId) => {
    const student = students?.find(s => s.id === studentId);
    return student?.email || "";
  };

  const getGradeForStudent = (studentId) => {
    return grades.find(g => g.studentId === studentId);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 rounded w-1/3"></div>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Award className="w-5 h-5 text-blue-600" />
              <span>Grade Management</span>
            </div>
            <Badge variant="outline">
              {grades.length} graded
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start space-x-3">
            {assignment.bookData?.thumbnail && (
              <img
                src={assignment.bookData.thumbnail}
                alt={assignment.bookData.title}
                className="w-12 h-16 object-cover rounded shadow-sm"
              />
            )}
            <div>
              <h3 className="font-medium text-gray-900">{assignment.title || "Assignment"}</h3>
              <p className="text-sm text-gray-600">
                {assignment.bookData?.title || "Book assignment"}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Due: {assignment.dueDate ? new Date(assignment.dueDate.toDate()).toLocaleDateString() : "No due date"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Students List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Student Grades</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {students?.map((student) => {
              const grade = getGradeForStudent(student.id);
              return (
                <div
                  key={student.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-medium text-sm">
                        {student.firstName?.[0]}{student.lastName?.[0]}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {student.firstName} {student.lastName}
                      </p>
                      <p className="text-sm text-gray-500">{student.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    {inlineEditing === student.id ? (
                      <div className="flex items-center space-x-2">
                        <div className="flex flex-col space-y-1">
                          <Input
                            type="text"
                            value={editFormData.gradeValue}
                            onChange={(e) => setEditFormData(prev => ({ ...prev, gradeValue: e.target.value }))}
                            className="w-20 h-8 text-sm"
                            placeholder="Grade"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveInlineEdit(student.id);
                              if (e.key === 'Escape') cancelInlineEdit();
                            }}
                          />
                          <Textarea
                            value={editFormData.feedback}
                            onChange={(e) => setEditFormData(prev => ({ ...prev, feedback: e.target.value }))}
                            className="w-32 h-16 text-xs resize-none"
                            placeholder="Feedback..."
                            rows={2}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') cancelInlineEdit();
                            }}
                          />
                        </div>
                        <div className="flex flex-col space-y-1">
                          <Button
                            size="sm"
                            onClick={() => saveInlineEdit(student.id)}
                            className="h-8 px-2 text-xs"
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={cancelInlineEdit}
                            className="h-8 px-2 text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : grade ? (
                      <div className="text-right">
                        <Badge 
                          className={`${getGradeColor(grade.gradeValue, grade.gradeType)} cursor-pointer hover:opacity-80`}
                          onClick={() => startInlineEdit(grade, student)}
                          title="Click to edit grade"
                        >
                          {formatGradeDisplay(grade.gradeValue, grade.gradeType, grade.maxPoints)}
                        </Badge>
                        {grade.feedback && (
                          <div className="mt-1">
                            <p className="text-xs text-gray-600 max-w-40 truncate cursor-pointer hover:text-gray-800" 
                               title={grade.feedback}
                               onClick={() => startInlineEdit(grade, student)}>
                              💬 {grade.feedback}
                            </p>
                          </div>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                          {grade.createdAt ? new Date(grade.createdAt.toDate()).toLocaleDateString() : ""}
                        </p>
                      </div>
                    ) : (
                      <Badge 
                        variant="outline" 
                        className="cursor-pointer hover:bg-gray-50"
                        onClick={() => startInlineEdit(null, student)}
                        title="Click to add grade"
                      >
                        Not graded
                      </Badge>
                    )}

                  </div>
                </div>
              );
            })}

            {(!students || students.length === 0) && (
              <div className="text-center py-8 text-gray-500">
                <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No students assigned to this assignment</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Grade Input Modal */}
      {showGradeInput && selectedStudent && (
        <GradeInput
          assignment={assignment}
          student={selectedStudent}
          existingGrade={getGradeForStudent(selectedStudent.id)}
          onSubmit={handleGradeSubmit}
          onCancel={() => {
            setShowGradeInput(false);
            setSelectedStudent(null);
          }}
        />
      )}
    </div>
  );
}