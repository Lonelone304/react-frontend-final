import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useUser } from "../contexts/UserContext";

export default function Books() {
  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const { user } = useUser();
  const isAdmin = user.role === "ADMIN";

  const [books, setBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [filters, setFilters] = useState({
    title: "",
    author: "",
  });
  const [newBook, setNewBook] = useState({
    title: "",
    author: "",
    quantity: 1,
    location: "",
  });

  const loadBooks = useCallback(async (nextFilters) => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const params = new URLSearchParams();
      if (nextFilters.title) params.set("title", nextFilters.title);
      if (nextFilters.author) params.set("author", nextFilters.author);
      if (isAdmin && includeDeleted) params.set("includeDeleted", "true");

      const result = await fetch(`${API_URL}/api/books?${params.toString()}`, {
        method: "GET",
        credentials: "include",
      });
      if (!result.ok) {
        const data = await result.json().catch(() => ({}));
        throw new Error(data?.message || "Cannot load books");
      }

      const data = await result.json();
      setBooks(data?.data || []);
    } catch (error) {
      setErrorMsg(error.message || "Cannot load books");
      setBooks([]);
    } finally {
      setIsLoading(false);
    }
  }, [API_URL, includeDeleted, isAdmin]);

  async function onCreateBook(event) {
    event.preventDefault();
    setErrorMsg("");

    const payload = {
      title: newBook.title,
      author: newBook.author,
      quantity: Number(newBook.quantity),
      location: newBook.location,
    };

    const result = await fetch(`${API_URL}/api/books`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    if (!result.ok) {
      const data = await result.json().catch(() => ({}));
      setErrorMsg(data?.message || "Cannot create book");
      return;
    }

    setNewBook({
      title: "",
      author: "",
      quantity: 1,
      location: "",
    });
    await loadBooks(filters);
  }

  function onSearch(event) {
    event.preventDefault();
    loadBooks(filters);
  }

  useEffect(() => {
    loadBooks(filters);
  }, [filters, loadBooks]);

  return (
    <div>
      <h2>Books</h2>

      <form onSubmit={onSearch}>
        <input
          type="text"
          placeholder="Filter by title"
          value={filters.title}
          onChange={(event) => {
            setFilters((prev) => ({ ...prev, title: event.target.value }));
          }}
        />
        <input
          type="text"
          placeholder="Filter by author"
          value={filters.author}
          onChange={(event) => {
            setFilters((prev) => ({ ...prev, author: event.target.value }));
          }}
        />
        <button type="submit">Search</button>
      </form>

      {isAdmin && (
        <label>
          <input
            type="checkbox"
            checked={includeDeleted}
            onChange={(event) => setIncludeDeleted(event.target.checked)}
          />
          Show deleted books
        </label>
      )}

      {isAdmin && (
        <form onSubmit={onCreateBook}>
          <h3>Create Book</h3>
          <input
            type="text"
            placeholder="Title"
            value={newBook.title}
            onChange={(event) => {
              setNewBook((prev) => ({ ...prev, title: event.target.value }));
            }}
          />
          <input
            type="text"
            placeholder="Author"
            value={newBook.author}
            onChange={(event) => {
              setNewBook((prev) => ({ ...prev, author: event.target.value }));
            }}
          />
          <input
            type="number"
            placeholder="Quantity"
            min="0"
            value={newBook.quantity}
            onChange={(event) => {
              setNewBook((prev) => ({ ...prev, quantity: event.target.value }));
            }}
          />
          <input
            type="text"
            placeholder="Location"
            value={newBook.location}
            onChange={(event) => {
              setNewBook((prev) => ({ ...prev, location: event.target.value }));
            }}
          />
          <button type="submit">Create</button>
        </form>
      )}

      {errorMsg && <div>{errorMsg}</div>}
      {isLoading && <div>Loading books...</div>}

      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>Title</th>
            <th>Author</th>
            <th>Quantity</th>
            <th>Location</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {books.length === 0 && !isLoading && (
            <tr>
              <td colSpan="6">No books found</td>
            </tr>
          )}
          {books.map((book) => (
            <tr key={book.id}>
              <td>{book.title}</td>
              <td>{book.author}</td>
              <td>{book.quantity}</td>
              <td>{book.location}</td>
              <td>{book.status}</td>
              <td>
                <Link to={`/books/${book.id}`}>View</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
