"use client";

import { useState } from "react";
import { useAuth } from "./AuthContext";
import { searchBooks, formatBookData } from "../lib/googleBooks";
import { createAssignment } from "../lib/firestore";
import BookReader from "./BookReader";

export default function AssignmentCreator({ studentId, onAssignmentCreated }) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDescription, setAssignmentDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [bookReaderOpen, setBookReaderOpen] = useState(false);
  const [selectedBookForReading, setSelectedBookForReading] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setLoading(true);
    try {
      const books = await searchBooks(searchQuery);
      const formattedBooks = books.map(formatBookData);
      setSearchResults(formattedBooks);
    } catch (error) {
      console.error("Error searching books:", error);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBookSelect = (book) => {
    setSelectedBook(book);
    // Don't auto-populate title and description anymore
    // setAssignmentTitle(`Read: ${book.title}`);
    // setAssignmentDescription(`Read the book "${book.title}" by ${book.authors.join(", ")}`);
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();

    if (!selectedBook) {
      alert("Please select a book for the assignment.");
      return;
    }

    if (!assignmentTitle.trim()) {
      alert("Please enter an assignment title.");
      return;
    }

    if (!assignmentDescription.trim()) {
      alert("Please enter an assignment description.");
      return;
    }

    if (!dueDate) {
      alert("Please select a due date for the assignment.");
      return;
    }

    if (!user) {
      alert("You must be logged in to create an assignment.");
      return;
    }

    setCreating(true);
    try {
      const assignmentData = {
        title: assignmentTitle,
        description: assignmentDescription,
        bookData: selectedBook,
        dueDate: dueDate ? new Date(dueDate) : null,
        createdAt: new Date()
      };

      await createAssignment(user.uid, studentId, assignmentData);

      // Reset form but keep search results
      setSelectedBook(null);
      setAssignmentTitle("");
      setAssignmentDescription("");
      setDueDate("");
      // Don't reset searchQuery and searchResults so tutor can create multiple assignments quickly

      if (onAssignmentCreated) {
        onAssignmentCreated();
      }

      alert("Assignment created successfully!");
    } catch (error) {
      console.error("Error creating assignment:", error);
      alert("Failed to create assignment. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleReadBook = (book) => {
    setSelectedBookForReading(book);
    setBookReaderOpen(true);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h3 className="text-lg font-semibold mb-4">Create Assignment</h3>

      {/* Search Books */}
      <div className="mb-6">
        <h4 className="font-medium text-sm mb-2">Search Books</h4>
        <form onSubmit={handleSearch} className="flex space-x-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for books..."
            className="flex-1 p-2 border rounded focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </form>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="mt-4 space-y-2 max-h-60 overflow-y-auto">
            {searchResults.map((book) => (
              <div
                key={book.id}
                onClick={() => handleBookSelect(book)}
                className={`p-3 border rounded cursor-pointer hover:bg-gray-50 ${
                  selectedBook?.id === book.id ? "border-blue-500 bg-blue-50" : ""
                }`}
              >
                <div className="flex space-x-3">
                  {book.thumbnail && (
                    <img
                      src={book.thumbnail}
                      alt={book.title}
                      className="w-12 h-16 object-cover rounded"
                    />
                  )}
                  <div className="flex-1">
                    <h4 className="font-medium text-sm">{book.title}</h4>
                    <p className="text-xs text-gray-600">
                      by {book.authors?.join(", ") || "Unknown Author"}
                    </p>
                    <p className="text-xs text-gray-500 line-clamp-2">
                      {book.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Selected Book */}
      <div className="mb-6">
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
                  type="button"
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

      {/* Assignment Title */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Assignment Title
        </label>
        <input
          type="text"
          value={assignmentTitle}
          onChange={(e) => setAssignmentTitle(e.target.value)}
          placeholder="Enter assignment title..."
          className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      {/* Assignment Description */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Assignment Description
        </label>
        <textarea
          value={assignmentDescription}
          onChange={(e) => setAssignmentDescription(e.target.value)}
          placeholder="Enter assignment description..."
          rows="3"
          className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      {/* Due Date */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Due Date
        </label>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      {/* Create Button */}
      <button
        type="submit"
        onClick={handleCreateAssignment}
        disabled={creating || !selectedBook || !assignmentTitle.trim() || !assignmentDescription.trim() || !dueDate}
        className="w-full bg-green-500 text-white py-2 px-4 rounded hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {creating ? "Creating Assignment..." : "Create Assignment"}
      </button>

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