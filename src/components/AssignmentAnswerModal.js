"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Input } from "./ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Badge } from "./ui/badge";
import { Loader2, BookOpen, Calendar, User, CheckCircle, Clock, Play, FileText } from "lucide-react";
import { motion } from "framer-motion";

export default function AssignmentAnswerModal({ 
  assignment, 
  isOpen, 
  onClose, 
  onSubmit, 
  isSubmitting = false 
}) {
  const [answer, setAnswer] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!answer.trim()) return;

    const answerData = {
      answer: answer.trim(),
      attachmentUrl: attachmentUrl.trim() || null,
      submittedAt: new Date()
    };

    await onSubmit(answerData);
    
    // Reset form
    setAnswer("");
    setAttachmentUrl("");
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "in_progress":
        return "bg-blue-100 text-blue-800";
      case "assigned":
        return "bg-yellow-100 text-yellow-800";
      case "graded":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4" />;
      case "in_progress":
        return <Clock className="w-4 h-4" />;
      case "assigned":
        return <Play className="w-4 h-4" />;
      case "graded":
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  if (!assignment) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Submit Assignment Answer
          </DialogTitle>
          <DialogDescription>
            Complete your assignment by providing your answer and any additional resources.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Assignment Details */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-50 rounded-lg p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-lg text-gray-900">{assignment.title}</h3>
              <Badge className={`flex items-center gap-1 ${getStatusColor(assignment.status)}`}>
                {getStatusIcon(assignment.status)}
                {assignment.status.replace("_", " ")}
              </Badge>
            </div>

            <p className="text-gray-600 mb-4">{assignment.description}</p>

            {/* Book Information */}
            {assignment.bookData && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <div className="flex items-start space-x-3">
                  {assignment.bookData.thumbnail && (
                    <img
                      src={assignment.bookData.thumbnail}
                      alt={assignment.bookData.title}
                      className="w-16 h-20 object-cover rounded shadow-sm"
                    />
                  )}
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 mb-1">{assignment.bookData.title}</h4>
                    <p className="text-sm text-gray-600 mb-2">
                      by {assignment.bookData.authors?.join(", ") || "Unknown Author"}
                    </p>
                    <div className="flex items-center text-sm text-blue-600">
                      <BookOpen className="w-4 h-4 mr-1" />
                      Referenced Book
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Assignment Metadata */}
            <div className="flex flex-wrap gap-4 text-sm text-gray-500">
              {assignment.dueDate && (
                <div className="flex items-center">
                  <Calendar className="w-4 h-4 mr-1" />
                  <span>Due: {new Date(assignment.dueDate.toDate ? assignment.dueDate.toDate() : assignment.dueDate).toLocaleDateString()}</span>
                </div>
              )}
              {assignment.tutor && (
                <div className="flex items-center">
                  <User className="w-4 h-4 mr-1" />
                  <span>Assigned by: {assignment.tutor.name || assignment.tutor.email}</span>
                </div>
              )}
            </div>

            {/* Previous Answer Display */}
            {assignment.studentAnswer && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h5 className="font-medium text-yellow-800 mb-2">Previous Answer:</h5>
                <p className="text-sm text-yellow-700 mb-2">{assignment.studentAnswer.answer}</p>
                {assignment.studentAnswer.attachmentUrl && (
                  <a
                    href={assignment.studentAnswer.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:text-blue-800 underline"
                  >
                    View Attachment
                  </a>
                )}
                {assignment.studentAnswer.submittedAt && (
                  <p className="text-xs text-yellow-600 mt-2">
                    Submitted: {new Date(assignment.studentAnswer.submittedAt.toDate ? assignment.studentAnswer.submittedAt.toDate() : assignment.studentAnswer.submittedAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}            {/* Grade Display */}
            {assignment.grade && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <h5 className="font-medium text-green-800 mb-2">Grade Received:</h5>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-green-700">{assignment.grade.value}</span>
                  {assignment.grade.feedback && (
                    <span className="text-sm text-green-600">- {assignment.grade.feedback}</span>
                  )}
                </div>
              </div>
            )}
          </motion.div>

          {/* Answer Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Your Answer *
              </label>
              <Textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Provide your detailed answer to the assignment..."
                rows={6}
                required
                disabled={isSubmitting}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Attachment URL (Optional)
              </label>
              <Input
                type="url"
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                placeholder="https://example.com/my-document.pdf"
                disabled={isSubmitting}
                className="w-full"
              />
              <p className="text-xs text-gray-500 mt-1">
                Provide a link to any supporting documents, images, or resources
              </p>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!answer.trim() || isSubmitting}
                className="min-w-[120px]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Submitting...
                  </>
                ) : (
                  "Submit Answer"
                )}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}