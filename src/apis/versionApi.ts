import axios, { AxiosResponse } from "axios";
import { API_PATHS } from "../shared/constants/apiPaths";
import {
  VersionResponseDto,
  CreateVersionDto,
  UpdateVersionDto,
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

export const versionApi = {
  getByProject: async (projectId: string): Promise<VersionResponseDto[]> => {
    const response: AxiosResponse<VersionResponseDto[]> = await api.get(
      API_PATHS.PROJECT_VERSIONS(projectId)
    );
    return response.data;
  },

  getById: async (id: string): Promise<VersionResponseDto> => {
    const response: AxiosResponse<VersionResponseDto> = await api.get(
      API_PATHS.VERSION(id)
    );
    return response.data;
  },

  create: async (
    projectId: string,
    data: CreateVersionDto
  ): Promise<VersionResponseDto> => {
    const response: AxiosResponse<VersionResponseDto> = await api.post(
      API_PATHS.PROJECT_VERSIONS(projectId),
      data
    );
    return response.data;
  },

  update: async (
    id: string,
    data: UpdateVersionDto
  ): Promise<VersionResponseDto> => {
    const response: AxiosResponse<VersionResponseDto> = await api.put(
      API_PATHS.VERSION(id),
      data
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(API_PATHS.VERSION(id));
  },
};
