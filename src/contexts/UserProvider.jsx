//UserProvider.jsx

import { useCallback, useEffect, useState } from "react";
import { UserContext } from "./UserContext";

const INITIAL_USER = {
  isLoggedIn: false,
  id: "",
  name: "",
  email: "",
  role: "",
};

export function UserProvider ({children}) {

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(() => {
    const session = localStorage.getItem("session");
    if (!session) return INITIAL_USER;
    try {
      const parsed = JSON.parse(session);
      return parsed?.isLoggedIn ? parsed : INITIAL_USER;
    } catch {
      return INITIAL_USER;
    }
  });

  const saveSession = useCallback((nextUser) => {
    localStorage.setItem("session", JSON.stringify(nextUser));
  }, []);

  const clearSession = useCallback(() => {
    localStorage.setItem("session", JSON.stringify(INITIAL_USER));
  }, []);

  function mapUserPayload(userPayload) {
    return {
      isLoggedIn: true,
      id: userPayload?.id || "",
      name: userPayload?.name || "",
      email: userPayload?.email || "",
      role: userPayload?.role || "",
    };
  }

  const refreshProfile = useCallback(async () => {
    const result = await fetch(`${API_URL}/api/user/profile`, {
      method: "GET",
      credentials: "include",
    });
    if (!result.ok) {
      setUser(INITIAL_USER);
      clearSession();
      return false;
    }
    const data = await result.json();
    const nextUser = mapUserPayload(data?.user);
    setUser(nextUser);
    saveSession(nextUser);
    return true;
  }, [API_URL, clearSession, saveSession]);

  useEffect(() => {
    let mounted = true;

    async function syncSessionWithServer() {
      try {
        await refreshProfile();
      } catch {
        if (mounted) {
          setUser(INITIAL_USER);
          clearSession();
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    syncSessionWithServer();
    return () => {
      mounted = false;
    };
  }, [clearSession, refreshProfile]);

  const login = async (email, password) => {
    setIsLoading(true);
    try {
      const result = await fetch(`${API_URL}/api/user/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      if (!result.ok) {
        return false;
      }

      const data = await result.json();
      const nextUser = mapUserPayload(data?.user);
      setUser(nextUser);
      saveSession(nextUser);
      return true;
    } catch {
      setUser(INITIAL_USER);
      clearSession();
      return false;
    } finally {
      setIsLoading(false);
    }
  }

  const logout = async () => {
    setIsLoading(true);
    try {
      await fetch(`${API_URL}/api/user/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Best effort logout; clear local session even when network fails.
    }
    const newUser = { ...INITIAL_USER };
    setUser(newUser);
    saveSession(newUser);
    setIsLoading(false);
  }

  const contextValue = { user, isLoading, login, logout, refreshProfile };

  return (
    <UserContext.Provider value={contextValue}>
      {children}
    </UserContext.Provider>
  );
}
