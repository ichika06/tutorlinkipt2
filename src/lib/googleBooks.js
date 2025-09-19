// Google Books API utilities
import axios from "axios";

const GOOGLE_BOOKS_API_BASE = "https://www.googleapis.com/books/v1";

export const searchBooks = async (query, maxResults = 10) => {
  try {
    const response = await axios.get(`${GOOGLE_BOOKS_API_BASE}/volumes`, {
      params: {
        q: query,
        maxResults,
        key: process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY
      }
    });

    return response.data.items || [];
  } catch (error) {
    console.error("Error searching books:", error);
    return [];
  }
};

export const getBookDetails = async (bookId) => {
  try {
    const response = await axios.get(`${GOOGLE_BOOKS_API_BASE}/volumes/${bookId}`, {
      params: {
        key: process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY
      }
    });

    return response.data;
  } catch (error) {
    console.error("Error getting book details:", error);
    return null;
  }
};

export const getBookEmbedUrl = (bookId) => {
  // Use Google Books official embed format that matches their iframe code
  return `https://books.google.com/books?id=${bookId}&lpg=PP1&pg=PP1&output=embed`;
};

export const formatBookData = (bookItem) => {
  const volumeInfo = bookItem.volumeInfo;

  return {
    id: bookItem.id,
    title: volumeInfo.title,
    authors: volumeInfo.authors || [],
    description: volumeInfo.description || "",
    thumbnail: volumeInfo.imageLinks?.thumbnail || "",
    publishedDate: volumeInfo.publishedDate,
    pageCount: volumeInfo.pageCount,
    categories: volumeInfo.categories || [],
    previewLink: volumeInfo.previewLink,
    embedUrl: getBookEmbedUrl(bookItem.id),
    infoLink: volumeInfo.infoLink
  };
};