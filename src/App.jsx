import "./App.css";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import RequireAuth from "./middleware/RequireAuth";
import Login from "./components/Login";
import Logout from "./components/Logout";
import Books from "./components/Books";
import BookBorrow from "./components/BookBorrow";
import BookDetail from "./components/BookDetail";
import { useUser } from "./contexts/UserContext";

function AppLayout({ children }) {
  const { user } = useUser();

  return (
    <div>
      <h1>Library Management System</h1>
      <div>
        Logged in as: {user.email} ({user.role})
      </div>
      <nav>
        <Link to="/books">Books</Link> |{" "}
        {(user.role === "USER" || user.role === "ADMIN") && (
          <>
            <Link to="/borrow">Borrow</Link> |{" "}
          </>
        )}
        <Link to="/logout">Logout</Link>
      </nav>
      <hr />
      {children}
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/logout"
        element={
          <RequireAuth>
            <Logout />
          </RequireAuth>
        }
      />
      <Route
        path="/books"
        element={
          <RequireAuth>
            <AppLayout>
              <Books />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/books/:id"
        element={
          <RequireAuth>
            <AppLayout>
              <BookDetail />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/borrow"
        element={
          <RequireAuth>
            <AppLayout>
              <BookBorrow />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/"
        element={
          <RequireAuth>
            <Navigate to="/books" replace />
          </RequireAuth>
        }
      />
      <Route
        path="*"
        element={
        <RequireAuth>
            <Navigate to="/books" replace />
        </RequireAuth>
        }
      />
    </Routes>
  );
}

export default App;
