import { createContext } from "react";
import {
  LoginDto,
  EmployeeLoginDto,
  RegisterDto,
  UserResponseDto,
  EmployeeResponseDto,
} from "../../shared/types/dto";

export type AuthUser = UserResponseDto | EmployeeResponseDto;

export interface AuthContextType {
  user: AuthUser | null;
  token: string | null;

  /**
   * Attempt to log in as admin or employee.
   * On success, context will be updated; on failure, returns { success: false, message }.
   */
  login: (
    data: LoginDto | EmployeeLoginDto
  ) => Promise<{ success: boolean; message?: string }>;

  /**
   * Register a new admin + company. Returns success flag.
   * You might choose to auto-log-in after registering, but here we simply return the result.
   */
  register: (
    data: RegisterDto
  ) => Promise<{ success: boolean; message?: string }>;

  /** Log out (server-side token revoke + client-side clear). */
  logout: () => Promise<void>;

  /** `true` if we have a valid token + user object. */
  isAuthenticated: boolean;

  /** `true` if logged-in user has `role === 'admin'`. */
  isAdmin: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);
