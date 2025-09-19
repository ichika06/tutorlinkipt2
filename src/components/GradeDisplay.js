"use client";

import { useState, useEffect } from "react";
import { Star, BookOpen, Calendar, MessageSquare, Award } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { getGrade } from "../lib/firestore";
import { GRADE_TYPES } from "../lib/firestore";

export default function GradeDisplay({ assignment, studentId, compact = false }) {
  const [grade, setGrade] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (assignment && studentId) {
      loadGrade();
    }
  }, [assignment, studentId]);

  const loadGrade = async () => {
    try {
      setLoading(true);
      const gradeData = await getGrade(assignment.id, studentId);
      setGrade(gradeData);
    } catch (error) {
      console.error("Error loading grade:", error);
    } finally {
      setLoading(false);
    }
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
        // For points, we'd need to compare with max points
        return "bg-blue-100 text-blue-800";

      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatGradeDisplay = (gradeValue, gradeType, maxPoints) => {
    if (!gradeValue) return "Not graded";

    switch (gradeType) {
      case GRADE_TYPES.PERCENTAGE:
        return `${gradeValue}%`;
      case GRADE_TYPES.POINTS:
        return maxPoints ? `${gradeValue}/${maxPoints}` : gradeValue;
      case GRADE_TYPES.LETTER:
        return gradeValue.toUpperCase();
      default:
        return gradeValue;
    }
  };

  if (loading) {
    return (
      <Card className={compact ? "p-3" : ""}>
        <CardContent className="p-4">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-8 bg-gray-200 rounded w-1/2"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!grade) {
    return (
      <Card className={compact ? "p-3" : ""}>
        <CardContent className="p-4 text-center">
          <Award className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-gray-500 text-sm">Not graded yet</p>
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return (
      <div className="flex items-center justify-between p-3 bg-white border rounded-lg">
        <div className="flex items-center space-x-3">
          {assignment.bookData?.thumbnail && (
            <img
              src={assignment.bookData.thumbnail}
              alt={assignment.bookData.title}
              className="w-8 h-10 object-cover rounded"
            />
          )}
          <div>
            <p className="font-medium text-sm">{assignment.title || "Assignment"}</p>
            <p className="text-xs text-gray-500">
              {assignment.bookData?.title || "Book assignment"}
            </p>
          </div>
        </div>
        <Badge className={getGradeColor(grade.gradeValue, grade.gradeType)}>
          {formatGradeDisplay(grade.gradeValue, grade.gradeType, grade.maxPoints)}
        </Badge>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Award className="w-5 h-5 text-blue-600" />
          <span>Grade</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Assignment Info */}
        <div className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
          {assignment.bookData?.thumbnail && (
            <img
              src={assignment.bookData.thumbnail}
              alt={assignment.bookData.title}
              className="w-12 h-16 object-cover rounded shadow-sm"
            />
          )}
          <div className="flex-1">
            <h3 className="font-medium text-gray-900">{assignment.title || "Assignment"}</h3>
            <p className="text-sm text-gray-600">
              {assignment.bookData?.title || "Book assignment"}
            </p>
            <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
              <div className="flex items-center space-x-1">
                <Calendar className="w-3 h-3" />
                <span>
                  {grade.createdAt ? new Date(grade.createdAt.toDate ? grade.createdAt.toDate() : grade.createdAt).toLocaleDateString() : "Graded"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Grade Display */}
        <div className="text-center py-4">
          <div className="inline-flex items-center space-x-2">
            <Star className="w-6 h-6 text-yellow-500" />
            <Badge
              className={`text-2xl px-4 py-2 ${getGradeColor(grade.gradeValue, grade.gradeType)}`}
            >
              {formatGradeDisplay(grade.gradeValue, grade.gradeType, grade.maxPoints)}
            </Badge>
            <Star className="w-6 h-6 text-yellow-500" />
          </div>
          <p className="text-sm text-gray-600 mt-2">
            {grade.gradeType === GRADE_TYPES.PERCENTAGE && "Percentage Grade"}
            {grade.gradeType === GRADE_TYPES.POINTS && "Points Grade"}
            {grade.gradeType === GRADE_TYPES.LETTER && "Letter Grade"}
          </p>
        </div>

        {/* Feedback */}
        {grade.feedback && (
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <MessageSquare className="w-4 h-4 text-gray-500" />
              <span className="font-medium text-gray-900">Feedback</span>
            </div>
            <div className="p-3 bg-blue-50 border-l-4 border-blue-400 rounded">
              <p className="text-gray-700 whitespace-pre-wrap">{grade.feedback}</p>
            </div>
          </div>
        )}

        {/* Grade Details */}
        <div className="text-xs text-gray-500 space-y-1">
          <p>Graded on: {grade.createdAt ? new Date(grade.createdAt.toDate ? grade.createdAt.toDate() : grade.createdAt).toLocaleString() : "Unknown"}</p>
          {grade.updatedAt && grade.updatedAt !== grade.createdAt && (
            <p>Last updated: {new Date(grade.updatedAt.toDate ? grade.updatedAt.toDate() : grade.updatedAt).toLocaleString()}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}