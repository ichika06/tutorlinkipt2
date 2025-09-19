"use client";

import { useState, useEffect } from "react";
import { Award, MessageSquare, Save, X, Edit } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { gradeAssignment, updateAssignmentGrade, GRADE_TYPES } from "../lib/firestore";

export default function GradeManagement({ assignment, onGradeUpdated }) {
  const [loading, setLoading] = useState(false);
  const [editingGrade, setEditingGrade] = useState(false);
  const [editFormData, setEditFormData] = useState({
    value: "",
    feedback: "",
    type: GRADE_TYPES.PERCENTAGE
  });

  useEffect(() => {
    if (assignment?.grade) {
      setEditFormData({
        value: assignment.grade.value || "",
        feedback: assignment.grade.feedback || "",
        type: assignment.grade.type || GRADE_TYPES.PERCENTAGE
      });
    }
  }, [assignment]);

  const handleGradeSubmit = async () => {
    try {
      setLoading(true);
      const gradeData = {
        value: editFormData.value,
        feedback: editFormData.feedback,
        type: editFormData.type
      };

      if (assignment.grade) {
        await updateAssignmentGrade(assignment.id, gradeData);
      } else {
        await gradeAssignment(assignment.id, gradeData);
      }

      setEditingGrade(false);
      if (onGradeUpdated) {
        onGradeUpdated();
      }
    } catch (error) {
      console.error("Error saving grade:", error);
      alert("Failed to save grade. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Award className="w-5 h-5 text-blue-600" />
              <span>Grade Assignment</span>
            </div>
            <Badge variant="outline">
              {assignment?.grade ? "Graded" : "Not Graded"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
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
                <p className="text-sm text-gray-600 mb-2">{assignment.description}</p>
                {assignment.bookData && (
                  <p className="text-sm text-gray-600">
                    Book: {assignment.bookData.title}
                  </p>
                )}
              </div>
            </div>

            {assignment.studentAnswer && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Student Answer
                </h4>
                <div className="bg-white rounded p-3 mb-3">
                  <p className="text-sm text-gray-800 whitespace-pre-wrap">{assignment.studentAnswer.answer}</p>
                </div>
                {assignment.studentAnswer.submittedAt && (
                  <p className="text-xs text-blue-600">
                    Submitted: {new Date(assignment.studentAnswer.submittedAt.toDate ? assignment.studentAnswer.submittedAt.toDate() : assignment.studentAnswer.submittedAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}

            {assignment.grade && !editingGrade && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-green-900 flex items-center gap-2">
                    <Award className="w-4 h-4" />
                    Current Grade
                  </h4>
                  <Button variant="ghost" size="sm" onClick={() => setEditingGrade(true)}>
                    <Edit className="w-4 h-4 mr-1" />
                    Edit
                  </Button>
                </div>
                <div className="mt-2">
                  <Badge className="bg-green-100 text-green-800 mb-2">
                    {assignment.grade.type === GRADE_TYPES.PERCENTAGE ? `${assignment.grade.value}%` : assignment.grade.value}
                  </Badge>
                  {assignment.grade.feedback && (
                    <p className="text-sm text-green-700 mt-2">{assignment.grade.feedback}</p>
                  )}
                </div>
              </div>
            )}

            {(!assignment.grade || editingGrade) && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-4">
                  {assignment.grade ? "Edit Grade" : "Add Grade"}
                </h4>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Grade Type
                      </label>
                      <Select 
                        value={editFormData.type} 
                        onValueChange={(value) => setEditFormData(prev => ({ ...prev, type: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={GRADE_TYPES.PERCENTAGE}>Percentage</SelectItem>
                          <SelectItem value={GRADE_TYPES.LETTER}>Letter Grade</SelectItem>
                          <SelectItem value={GRADE_TYPES.POINTS}>Points</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Grade Value
                      </label>
                      <Input
                        type="text"
                        value={editFormData.value}
                        onChange={(e) => setEditFormData(prev => ({ ...prev, value: e.target.value }))}
                        placeholder="Enter grade"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Feedback (Optional)
                    </label>
                    <Textarea
                      value={editFormData.feedback}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, feedback: e.target.value }))}
                      placeholder="Provide feedback on the student's work..."
                      rows={3}
                    />
                  </div>
                  <div className="flex justify-end space-x-2">
                    {editingGrade && (
                      <Button variant="outline" onClick={() => setEditingGrade(false)} disabled={loading}>
                        <X className="w-4 h-4 mr-1" />
                        Cancel
                      </Button>
                    )}
                    <Button onClick={handleGradeSubmit} disabled={!editFormData.value.trim() || loading}>
                      <Save className="w-4 h-4 mr-1" />
                      {loading ? "Saving..." : assignment.grade ? "Update Grade" : "Save Grade"}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}