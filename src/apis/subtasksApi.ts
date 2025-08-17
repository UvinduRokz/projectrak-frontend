import axios, { AxiosResponse } from "axios";
import { API_PATHS } from "../shared/constants/apiPaths";
import {
  SubtaskResponseDto,
  CreateSubtaskDto,
  UpdateSubtaskDto,
} from "../shared/types/dto";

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

export const subtaskApi = {
  getByTask: async (taskId: string): Promise<SubtaskResponseDto[]> => {
    const response: AxiosResponse<SubtaskResponseDto[]> = await api.get(
      API_PATHS.TASK_SUBTASKS(taskId)
    );
    return response.data;
  },

  create: async (
    taskId: string,
    data: CreateSubtaskDto
  ): Promise<SubtaskResponseDto> => {
    const response: AxiosResponse<SubtaskResponseDto> = await api.post(
      API_PATHS.TASK_SUBTASKS(taskId),
      data
    );
    return response.data;
  },

  update: async (
    id: string,
    data: UpdateSubtaskDto
  ): Promise<SubtaskResponseDto> => {
    const response: AxiosResponse<SubtaskResponseDto> = await api.put(
      API_PATHS.SUBTASK(id),
      data
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(API_PATHS.SUBTASK(id));
  },
};
