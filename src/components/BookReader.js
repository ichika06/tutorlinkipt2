"use client";

import { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "./ui/button";

export default function BookReader({ book, isOpen, onClose }) {
  const [loading, setLoading] = useState(true);
  const [iframeError, setIframeError] = useState(false);
  const iframeRef = useRef(null);

  useEffect(() => {
    if (isOpen && book) {
      setLoading(true);
      setIframeError(false);

      // Set a timeout for the iframe loading
      const timeout = setTimeout(() => {
        setLoading(false);
      }, 10000); // 10 seconds timeout

      return () => clearTimeout(timeout);
    }
  }, [isOpen, book]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  const handleIframeLoad = () => {
    console.log('Book preview iframe loaded');
    setLoading(false);

    // Note: CSS injection to hide Google Books controls is not possible due to cross-origin restrictions
    // The controls will remain visible, but our custom navigation will work alongside them
    console.log('Google Books controls will remain visible due to cross-origin policy - custom navigation will work alongside them');
  };

  const handleIframeError = () => {
    console.log('Book preview iframe failed to load');
    setLoading(false);
    setIframeError(true);
  };

  if (!isOpen || !book) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Top Control Bar */}
      <div className="absolute bottom-0 left-0 right-0 z-60 bg-black/80 backdrop-blur-sm border-b border-white/10">
        <div className="flex items-center justify-between p-1">
          <div className="flex items-center space-x-4">
            {/* Book Thumbnail */}
            <div className="flex items-center space-x-3">
              {book.thumbnail ? (
                <img
                  src={book.thumbnail}
                  alt={book.title}
                  className="w-12 h-16 object-cover rounded shadow-lg border border-white/20"
                />
              ) : (
                <div className="w-12 h-16 bg-white/10 rounded flex items-center justify-center border border-white/20">
                  <svg className="w-6 h-6 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
              )}

              {/* Book Info */}
              <div className="text-white text-sm max-w-md">
                <div className="font-medium truncate">{book.title}</div>
                <div className="text-white/70 truncate">
                  by {book.authors?.join(", ") || "Unknown Author"}
                </div>
                <div className="text-white/50 text-xs mt-1">
                  • Press ESC to close
                </div>
              </div>
            </div>
          </div>

          {/* Close Button */}
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            className="bg-white/10 hover:bg-white/20 text-white border-white/20"
          >
            <X className="w-4 h-4 mr-2" />
            Close
          </Button>
        </div>
      </div>

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-50">
          <div className="text-center text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-lg">Loading book preview...</p>
            <p className="text-sm opacity-75 mt-2">Press ESC to close • Use ← → arrow keys to navigate</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {iframeError && !loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-50">
          <div className="text-center text-white max-w-md mx-auto p-6">
            <div className="mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">Preview Unavailable</h3>
              <p className="text-gray-300 mb-6">
                This book preview couldn't be loaded. Try opening it directly in Google Books for full navigation controls.
              </p>
            </div>

            <div className="space-y-3">
              <Button
                onClick={() => {
                  const url = book.embedUrl || `https://books.google.com/books?id=${book.id}&lpg=PP1&pg=PP1&output=embed`;
                  window.open(url, '_blank');
                }}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                📖 Open in Google Books
              </Button>

              <Button
                onClick={onClose}
                variant="outline"
                className="w-full border-white text-white hover:bg-white hover:text-black"
              >
                Close Reader
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Full-size iframe */}
      <iframe
        ref={iframeRef}
        src={book.embedUrl || `https://books.google.com/books?id=${book.id}&lpg=PP1&pg=PP1&output=embed`}
        width="100%"
        height="100%"
        frameBorder="0"
        scrolling="no"
        style={{ border: '0px', marginTop: '0px' }}
        onLoad={handleIframeLoad}
        onError={handleIframeError}
        title={`Reading ${book.title}`}
        sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
        className="w-full h-full"
      />
    </div>
  );
}