"use client";

import { useState } from "react";
import { X, Star, Save, BookOpen } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { createGrade, updateGrade, getGrade } from "../lib/firestore";
import { GRADE_TYPES } from "../lib/firestore";

export default function GradeInput({ assignment, student, isOpen, onClose, onGradeSubmitted }) {
  const [loading, setLoading] = useState(false);
  const [gradeData, setGradeData] = useState({
    gradeType: GRADE_TYPES.PERCENTAGE,
    gradeValue: "",
    feedback: "",
    maxPoints: 100
  });

  // Load existing grade if it exists
  useState(() => {
    if (isOpen && assignment && student) {
      loadExistingGrade();
    }
  }, [isOpen, assignment, student]);

  const loadExistingGrade = async () => {
    try {
      const existingGrade = await getGrade(assignment.id, student.id);
      if (existingGrade) {
        setGradeData({
          gradeType: existingGrade.gradeType || GRADE_TYPES.PERCENTAGE,
          gradeValue: existingGrade.gradeValue || "",
          feedback: existingGrade.feedback || "",
          maxPoints: existingGrade.maxPoints || 100
        });
      }
    } catch (error) {
      console.error("Error loading existing grade:", error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!gradeData.gradeValue.trim()) {
      alert("Please enter a grade value");
      return;
    }

    setLoading(true);
    try {
      const gradePayload = {
        gradeType: gradeData.gradeType,
        gradeValue: gradeData.gradeValue,
        feedback: gradeData.feedback,
        maxPoints: gradeData.gradeType === GRADE_TYPES.POINTS ? gradeData.maxPoints : null
      };

      // Check if grade already exists
      const existingGrade = await getGrade(assignment.id, student.id);

      if (existingGrade) {
        // Update existing grade
        await updateGrade(existingGrade.id, gradePayload);
      } else {
        // Create new grade
        await createGrade(assignment.id, student.id, assignment.tutorId, gradePayload);
      }

      onGradeSubmitted && onGradeSubmitted();
      onClose();
    } catch (error) {
      console.error("Error submitting grade:", error);
      alert("Failed to submit grade. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getGradePlaceholder = () => {
    switch (gradeData.gradeType) {
      case GRADE_TYPES.LETTER:
        return "e.g., A, B+, C-";
      case GRADE_TYPES.PERCENTAGE:
        return "e.g., 85, 92.5";
      case GRADE_TYPES.POINTS:
        return `e.g., 85/${gradeData.maxPoints}`;
      default:
        return "Enter grade";
    }
  };

  if (!isOpen || !assignment || !student) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Grade Assignment</h2>
              <p className="text-sm text-gray-600">{student.name || student.email}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Assignment Info */}
        <div className="px-6 py-4 bg-gray-50 border-b">
          <div className="flex items-start space-x-3">
            {assignment.bookData?.thumbnail && (
              <img
                src={assignment.bookData.thumbnail}
                alt={assignment.bookData.title}
                className="w-12 h-16 object-cover rounded shadow-sm"
              />
            )}
            <div className="flex-1">
              <h3 className="font-medium text-gray-900">{assignment.title || "Assignment"}</h3>
              <p className="text-sm text-gray-600 line-clamp-2">
                {assignment.bookData?.title || "Book assignment"}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Due: {assignment.dueDate ? new Date(assignment.dueDate.toDate ? assignment.dueDate.toDate() : assignment.dueDate).toLocaleDateString() : "No due date"}
              </p>
            </div>
          </div>
        </div>

        {/* Grade Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Grade Type */}
          <div className="space-y-2">
            <Label htmlFor="gradeType">Grade Type</Label>
            <Select
              value={gradeData.gradeType}
              onValueChange={(value) => setGradeData(prev => ({ ...prev, gradeType: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select grade type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={GRADE_TYPES.PERCENTAGE}>Percentage (%)</SelectItem>
                <SelectItem value={GRADE_TYPES.POINTS}>Points</SelectItem>
                <SelectItem value={GRADE_TYPES.LETTER}>Letter Grade</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Max Points (only for points grading) */}
          {gradeData.gradeType === GRADE_TYPES.POINTS && (
            <div className="space-y-2">
              <Label htmlFor="maxPoints">Maximum Points</Label>
              <Input
                id="maxPoints"
                type="number"
                min="1"
                value={gradeData.maxPoints}
                onChange={(e) => setGradeData(prev => ({ ...prev, maxPoints: parseInt(e.target.value) || 100 }))}
                placeholder="100"
              />
            </div>
          )}

          {/* Grade Value */}
          <div className="space-y-2">
            <Label htmlFor="gradeValue">
              {gradeData.gradeType === GRADE_TYPES.POINTS ? "Points Earned" : "Grade"}
            </Label>
            <Input
              id="gradeValue"
              type={gradeData.gradeType === GRADE_TYPES.PERCENTAGE ? "number" : "text"}
              min={gradeData.gradeType === GRADE_TYPES.PERCENTAGE ? "0" : undefined}
              max={gradeData.gradeType === GRADE_TYPES.PERCENTAGE ? "100" : undefined}
              value={gradeData.gradeValue}
              onChange={(e) => setGradeData(prev => ({ ...prev, gradeValue: e.target.value }))}
              placeholder={getGradePlaceholder()}
              required
            />
          </div>

          {/* Feedback */}
          <div className="space-y-2">
            <Label htmlFor="feedback">Feedback (Optional)</Label>
            <Textarea
              id="feedback"
              value={gradeData.feedback}
              onChange={(e) => setGradeData(prev => ({ ...prev, feedback: e.target.value }))}
              placeholder="Provide constructive feedback for the student..."
              rows={4}
              className="resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Saving...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Save className="w-4 h-4" />
                  <span>Save Grade</span>
                </div>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}