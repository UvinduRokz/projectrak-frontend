import axios, { AxiosResponse } from "axios";
import { API_PATHS } from "../shared/constants/apiPaths";
import { UserResponseDto, UpdateUserDto } from "../shared/types/dto";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const userApi = {
  getAll: async (): Promise<UserResponseDto[]> => {
    const response: AxiosResponse<UserResponseDto[]> = await api.get(
      API_PATHS.USERS
    );
    return response.data;
  },

  getById: async (id: string): Promise<UserResponseDto> => {
    const response: AxiosResponse<UserResponseDto> = await api.get(
      API_PATHS.USER(id)
    );
    return response.data;
  },

  update: async (id: string, data: UpdateUserDto): Promise<UserResponseDto> => {
    const response: AxiosResponse<UserResponseDto> = await api.put(
      API_PATHS.USER(id),
      data
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(API_PATHS.USER(id));
  },
};
