import axios, { AxiosResponse } from "axios";
import { API_PATHS } from "../shared/constants/apiPaths";
import {
  LoginDto,
  EmployeeLoginDto,
  RegisterDto,
  AuthResponseDto,
  UserResponseDto,
  EmployeeResponseDto,
} from "../shared/types/dto";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: async (data: LoginDto): Promise<AuthResponseDto> => {
    const response: AxiosResponse<AuthResponseDto> = await api.post(
      API_PATHS.LOGIN,
      data
    );
    return response.data;
  },

  employeeLogin: async (data: EmployeeLoginDto): Promise<AuthResponseDto> => {
    const response: AxiosResponse<AuthResponseDto> = await api.post(
      API_PATHS.EMPLOYEE_LOGIN,
      data
    );
    return response.data;
  },

  register: async (data: RegisterDto): Promise<UserResponseDto> => {
    console.log("📤 Sending register request with data:", data);
    const response: AxiosResponse<UserResponseDto> = await api.post(
      API_PATHS.REGISTER,
      data
    );
    return response.data;
  },

  me: async (): Promise<UserResponseDto> => {
    const response: AxiosResponse<UserResponseDto> = await api.get(
      API_PATHS.ME
    );
    return response.data;
  },

  employeeMe: async (): Promise<EmployeeResponseDto> => {
    const response: AxiosResponse<EmployeeResponseDto> = await api.get(
      API_PATHS.EMPLOYEE_ME
    );
    return response.data;
  },

  logout: async (): Promise<{ message: string }> => {
    const response: AxiosResponse<{ message: string }> = await api.post(
      API_PATHS.LOGOUT
    );
    return response.data;
  },
};
