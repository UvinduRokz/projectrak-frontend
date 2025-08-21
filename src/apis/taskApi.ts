import axios, { AxiosResponse } from "axios";
import { API_PATHS } from "../shared/constants/apiPaths";
import {
  TaskResponseDto,
  CreateTaskDto,
  UpdateTaskDto,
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

export const taskApi = {
  getMyTasks: async (): Promise<TaskResponseDto[]> => {
    const path = API_PATHS.MY_TASKS ?? "/tasks/me";
    const response: AxiosResponse<TaskResponseDto[]> = await api.get(path);
    return response.data;
  },

  getByVersion: async (versionId: string): Promise<TaskResponseDto[]> => {
    const response: AxiosResponse<TaskResponseDto[]> = await api.get(
      API_PATHS.VERSION_TASKS(versionId)
    );
    return response.data;
  },

  getById: async (id: string): Promise<TaskResponseDto> => {
    const response: AxiosResponse<TaskResponseDto> = await api.get(
      API_PATHS.TASK(id)
    );
    return response.data;
  },

  getTasksByCategory: async (companyId: string): Promise<Record<string, TaskResponseDto[]>> => {
    const response: AxiosResponse<Record<string, TaskResponseDto[]>> = await api.get(
      API_PATHS.CATEGORIZED_TASKS,
      { params: { companyId } }
    );
    return response.data;
  },

  create: async (
    versionId: string,
    data: CreateTaskDto
  ): Promise<TaskResponseDto> => {
    const response: AxiosResponse<TaskResponseDto> = await api.post(
      API_PATHS.VERSION_TASKS(versionId),
      data
    );
    return response.data;
  },

  createMany: async (
    versionId: string,
    data: CreateTaskDto[]
  ): Promise<TaskResponseDto[]> => {
    const response: AxiosResponse<TaskResponseDto[]> = await api.post(
      API_PATHS.VERSION_TASKS(versionId),
      data
    );
    return response.data;
  },

  update: async (id: string, data: UpdateTaskDto): Promise<TaskResponseDto> => {
    const response: AxiosResponse<TaskResponseDto> = await api.put(
      API_PATHS.TASK(id),
      data
    );
    return response.data;
  },

  updateMany: async (
    data: UpdateTaskDto[]
  ): Promise<TaskResponseDto[]> => {
    const response: AxiosResponse<TaskResponseDto[]> = await api.put(
      API_PATHS.BASE_TASK,
      data
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(API_PATHS.TASK(id));
  },
};

export default taskApi;
