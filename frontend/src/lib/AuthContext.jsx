import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { API_BASE } from "../api";

const AuthContext = createContext(null);
const KEY = "jp_session";

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);

  const save = useCallback((value) => {
    setSession(value);
    if (value) localStorage.setItem(KEY, JSON.stringify(value));
    else localStorage.removeItem(KEY);
  }, []);

  // mode: "login" or "register"
  const authenticate = useCallback(
    async (mode, email, password) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 90000); // Render cold start
      try {
        const res = await fetch(`${API_BASE}/auth/${mode}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Could not sign in. Try again.");
        save({ guest: false, token: data.access_token, user: data.user });
      } catch (err) {
        if (err.name === "AbortError") throw new Error("The server is still waking up. Wait a few seconds and try again.");
        if (err instanceof TypeError) throw new Error("Could not reach the server. Check your connection and try again.");
        throw err;
      } finally {
        clearTimeout(timer);
      }
    },
    [save]
  );

  const continueAsGuest = useCallback(() => save({ guest: true }), [save]);
  const logout = useCallback(() => save(null), [save]);

  const value = useMemo(
    () => ({ session, authenticate, continueAsGuest, logout }),
    [session, authenticate, continueAsGuest, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
