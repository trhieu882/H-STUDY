import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { apiRequest, ApiError } from "../services/apiClient";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    let active = true;

    apiRequest("/auth/me")
      .then((result) => {
        if (!active) {
          return;
        }
        setUser(result.user);
        setStatus("authenticated");
      })
      .catch((error) => {
        if (!active) {
          return;
        }
        setUser(null);
        if (error instanceof ApiError && error.status === 401) {
          setStatus("anonymous");
          return;
        }

        setStatus("error");
        setSessionError(
          error instanceof Error
            ? error.message
            : "Không thể kiểm tra phiên đăng nhập.",
        );
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    setUser(result.user);
    setStatus("authenticated");
    setSessionError("");
    return result.user;
  }, []);

  const register = useCallback(async (details) => {
    const result = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(details),
    });
    setUser(result.user);
    setStatus("authenticated");
    setSessionError("");
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    await apiRequest("/auth/logout", { method: "POST" });
    setUser(null);
    setStatus("anonymous");
    setSessionError("");
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      sessionError,
      login,
      register,
      logout,
    }),
    [user, status, sessionError, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
