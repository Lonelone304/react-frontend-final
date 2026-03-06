import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useUser } from "../contexts/UserContext";

export default function BookDetail() {
  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useUser();
  const isAdmin = user.role === "ADMIN";

  const [book, setBook] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    quantity: 0,
    location: "",
    status: "ACTIVE",
  });

  const loadBook = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const result = await fetch(`${API_URL}/api/books/${id}`, {
        method: "GET",
        credentials: "include",
      });
      if (!result.ok) {
        const data = await result.json().catch(() => ({}));
        throw new Error(data?.message || "Cannot load book");
      }

      const data = await result.json();
      const detail = data?.data;
      setBook(detail);
      setFormData({
        title: detail?.title || "",
        author: detail?.author || "",
        quantity: detail?.quantity || 0,
        location: detail?.location || "",
        status: detail?.status || "ACTIVE",
      });
    } catch (error) {
      setErrorMsg(error.message || "Cannot load book");
      setBook(null);
    } finally {
      setIsLoading(false);
    }
  }, [API_URL, id]);

  useEffect(() => {
    loadBook();
  }, [loadBook]);

  async function onUpdateBook(event) {
    event.preventDefault();
    setErrorMsg("");

    const result = await fetch(`${API_URL}/api/books/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        title: formData.title,
        author: formData.author,
        quantity: Number(formData.quantity),
        location: formData.location,
        status: formData.status,
      }),
    });

    if (!result.ok) {
      const data = await result.json().catch(() => ({}));
      setErrorMsg(data?.message || "Cannot update book");
      return;
    }

    await loadBook();
  }

  async function onDeleteBook() {
    const confirmed = window.confirm("Soft delete this book?");
    if (!confirmed) return;

    setErrorMsg("");
    const result = await fetch(`${API_URL}/api/books/${id}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!result.ok) {
      const data = await result.json().catch(() => ({}));
      setErrorMsg(data?.message || "Cannot delete book");
      return;
    }

    navigate("/books");
  }

  if (isLoading) {
    return <div>Loading book detail...</div>;
  }

  if (!book) {
    return (
      <div>
        <h2>Book Detail</h2>
        <div>{errorMsg || "Book not found"}</div>
      </div>
    );
  }

  return (
    <div>
      <h2>Book Detail</h2>
      {errorMsg && <div>{errorMsg}</div>}

      {!isAdmin && (
        <table border="1" cellPadding="8">
          <tbody>
            <tr>
              <th>Title</th>
              <td>{book.title}</td>
            </tr>
            <tr>
              <th>Author</th>
              <td>{book.author}</td>
            </tr>
            <tr>
              <th>Quantity</th>
              <td>{book.quantity}</td>
            </tr>
            <tr>
              <th>Location</th>
              <td>{book.location}</td>
            </tr>
            <tr>
              <th>Status</th>
              <td>{book.status}</td>
            </tr>
          </tbody>
        </table>
      )}

      {isAdmin && (
        <form onSubmit={onUpdateBook}>
          <table>
            <tbody>
              <tr>
                <th>Title</th>
                <td>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(event) => {
                      setFormData((prev) => ({ ...prev, title: event.target.value }));
                    }}
                  />
                </td>
              </tr>
              <tr>
                <th>Author</th>
                <td>
                  <input
                    type="text"
                    value={formData.author}
                    onChange={(event) => {
                      setFormData((prev) => ({ ...prev, author: event.target.value }));
                    }}
                  />
                </td>
              </tr>
              <tr>
                <th>Quantity</th>
                <td>
                  <input
                    type="number"
                    min="0"
                    value={formData.quantity}
                    onChange={(event) => {
                      setFormData((prev) => ({ ...prev, quantity: event.target.value }));
                    }}
                  />
                </td>
              </tr>
              <tr>
                <th>Location</th>
                <td>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(event) => {
                      setFormData((prev) => ({ ...prev, location: event.target.value }));
                    }}
                  />
                </td>
              </tr>
              <tr>
                <th>Status</th>
                <td>
                  <select
                    value={formData.status}
                    onChange={(event) => {
                      setFormData((prev) => ({ ...prev, status: event.target.value }));
                    }}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DELETED">DELETED</option>
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
          <button type="submit">Update</button>
          <button type="button" onClick={onDeleteBook}>Soft Delete</button>
        </form>
      )}
    </div>
  );
}
