import React, { useState, useEffect } from "react";
import { authApi } from "../../apis/authApi";
import { handleApiError, isNetworkError } from "../../shared/utils/errorHandler";
import { LoginDto, EmployeeLoginDto, RegisterDto } from "../../shared/types/dto";
import { AuthContext, AuthUser } from "./AuthContext";

type Role = "admin" | "employee" | null;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem("access_token");
    const storedRole = localStorage.getItem("auth_role") as Role;
    if (!storedToken || !storedRole) {
      setLoading(false);
      return;
    }

    setToken(storedToken);
    setRole(storedRole);

    const restoreCall =
      storedRole === "admin" ? authApi.me() : authApi.employeeMe();

    restoreCall
      .then((meUser) => setUser(meUser))
      .catch((err) => {
        console.error("Session restore failed:", handleApiError(err));
        localStorage.removeItem("access_token");
        localStorage.removeItem("auth_role");
        setToken(null);
        setRole(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // Now using DTOs directly in the signature:
  async function login(
    data: LoginDto | EmployeeLoginDto
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const isEmployee = "passkey" in data;
      const resp = isEmployee
        ? await authApi.employeeLogin(data as EmployeeLoginDto)
        : await authApi.login(data as LoginDto);

      setToken(resp.access_token);
      setUser(resp.user);
      setRole(isEmployee ? "employee" : "admin");
      localStorage.setItem("access_token", resp.access_token);
      localStorage.setItem("auth_role", isEmployee ? "employee" : "admin");

      return { success: true };
    } catch (err) {
      if (isNetworkError(err)) {
        return {
          success: false,
          message: "Network error – check your connection.",
        };
      }
      return { success: false, message: handleApiError(err) };
    }
  }

  async function register(
    payload: RegisterDto
  ): Promise<{ success: boolean; message?: string }> {
    try {
      await authApi.register(payload);
      return { success: true };
    } catch (err) {
      return { success: false, message: handleApiError(err) };
    }
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout();
    } catch {
      /* ignore */
    }
    setToken(null);
    setUser(null);
    setRole(null);
    localStorage.removeItem("access_token");
    localStorage.removeItem("auth_role");
  }

  const isAuthenticated = Boolean(token && user);
  const isAdmin = role === "admin";

  if (loading) {
    return <div>Loading authentication…</div>;
  }

  return (
    <AuthContext.Provider
      value={{ user, token, login, register, logout, isAuthenticated, isAdmin }}
    >
      {children}
    </AuthContext.Provider>
  );
};
