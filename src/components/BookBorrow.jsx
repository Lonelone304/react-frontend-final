import { useCallback, useEffect, useState } from "react";
import { useUser } from "../contexts/UserContext";

export default function BookBorrow() {
  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const { user } = useUser();
  const isAdmin = user.role === "ADMIN";
  const isUser = user.role === "USER";

  const [requests, setRequests] = useState([]);
  const [books, setBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [formData, setFormData] = useState({
    bookId: "",
    targetDate: "",
  });

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const result = await fetch(`${API_URL}/api/borrow`, {
        method: "GET",
        credentials: "include",
      });
      if (!result.ok) {
        const data = await result.json().catch(() => ({}));
        throw new Error(data?.message || "Cannot load borrow requests");
      }
      const data = await result.json();
      setRequests(data?.data || []);
    } catch (error) {
      setErrorMsg(error.message || "Cannot load borrow requests");
      setRequests([]);
    } finally {
      setIsLoading(false);
    }
  }, [API_URL]);

  const loadBooksForUser = useCallback(async () => {
    if (!isUser) return;
    try {
      const result = await fetch(`${API_URL}/api/books`, {
        method: "GET",
        credentials: "include",
      });
      if (!result.ok) return;
      const data = await result.json();
      const activeBooks = (data?.data || []).filter((book) => book.status !== "DELETED");
      setBooks(activeBooks);
      if (activeBooks.length > 0) {
        setFormData((prev) => ({
          ...prev,
          bookId: prev.bookId || activeBooks[0].id,
        }));
      }
    } catch {
      setBooks([]);
    }
  }, [API_URL, isUser]);

  useEffect(() => {
    loadRequests();
    loadBooksForUser();
  }, [loadBooksForUser, loadRequests]);

  async function onCreateBorrowRequest(event) {
    event.preventDefault();
    setErrorMsg("");

    const result = await fetch(`${API_URL}/api/borrow`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        bookId: formData.bookId,
        targetDate: formData.targetDate,
      }),
    });

    if (!result.ok) {
      const data = await result.json().catch(() => ({}));
      setErrorMsg(data?.message || "Cannot create borrow request");
      return;
    }

    setFormData((prev) => ({ ...prev, targetDate: "" }));
    await loadRequests();
  }

  async function updateRequestStatus(id, requestStatus) {
    setErrorMsg("");
    const result = await fetch(`${API_URL}/api/borrow`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        id,
        requestStatus,
      }),
    });

    if (!result.ok) {
      const data = await result.json().catch(() => ({}));
      setErrorMsg(data?.message || "Cannot update request status");
      return;
    }

    await loadRequests();
    await loadBooksForUser();
  }

  function adminActions(request) {
    if (!isAdmin) return null;
    if (request.requestStatus === "INIT") {
      return (
        <>
          <button onClick={() => updateRequestStatus(request.id, "ACCEPTED")}>Accept</button>
          <button onClick={() => updateRequestStatus(request.id, "CLOSE-NO-AVAILABLE-BOOK")}>
            Close: No Book
          </button>
          <button onClick={() => updateRequestStatus(request.id, "CANCEL-ADMIN")}>
            Cancel
          </button>
        </>
      );
    }
    if (request.requestStatus === "ACCEPTED") {
      return (
        <button onClick={() => updateRequestStatus(request.id, "CANCEL-ADMIN")}>
          Cancel
        </button>
      );
    }
    return null;
  }

  function userActions(request) {
    if (!isUser) return null;
    if (request.requestStatus === "INIT" || request.requestStatus === "ACCEPTED") {
      return (
        <button onClick={() => updateRequestStatus(request.id, "CANCEL-USER")}>
          Cancel My Request
        </button>
      );
    }
    return null;
  }

  return (
    <div>
      <h2>Borrow Requests</h2>
      {errorMsg && <div>{errorMsg}</div>}

      {isUser && (
        <form onSubmit={onCreateBorrowRequest}>
          <h3>Create Borrow Request</h3>
          <select
            value={formData.bookId}
            onChange={(event) => {
              setFormData((prev) => ({ ...prev, bookId: event.target.value }));
            }}
            required
          >
            {books.length === 0 && <option value="">No books available</option>}
            {books.map((book) => (
              <option value={book.id} key={book.id}>
                {book.title} ({book.author}) - Qty: {book.quantity}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={formData.targetDate}
            onChange={(event) => {
              setFormData((prev) => ({ ...prev, targetDate: event.target.value }));
            }}
            required
          />
          <button type="submit" disabled={books.length === 0}>Submit Request</button>
        </form>
      )}

      {isLoading && <div>Loading borrow requests...</div>}
      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>Request ID</th>
            <th>User ID</th>
            <th>Book ID</th>
            <th>Created At</th>
            <th>Target Date</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {requests.length === 0 && !isLoading && (
            <tr>
              <td colSpan="7">No borrow requests</td>
            </tr>
          )}
          {requests.map((request) => (
            <tr key={request.id}>
              <td>{request.id}</td>
              <td>{request.userId}</td>
              <td>{request.bookId}</td>
              <td>{request.createdAt ? new Date(request.createdAt).toLocaleString() : "-"}</td>
              <td>{request.targetDate ? new Date(request.targetDate).toLocaleDateString() : "-"}</td>
              <td>{request.requestStatus}</td>
              <td>
                {adminActions(request)}
                {userActions(request)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
