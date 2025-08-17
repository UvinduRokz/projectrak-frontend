import axios, { AxiosResponse, AxiosRequestHeaders } from "axios";
import { API_PATHS } from "../shared/constants/apiPaths";
import {
  ProjectResponseDto,
  CreateProjectDto,
  UpdateProjectDto,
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
    const headers = (config.headers ?? {}) as AxiosRequestHeaders;
    headers.Authorization = `Bearer ${token}`;
    config.headers = headers;
  }
  return config;
});

export const projectApi = {
  getAll: async (companyId?: string): Promise<ProjectResponseDto[]> => {
    // send both names so the backend picks whichever it reads
    const params = companyId ? { companyId, company_id: companyId } : {};
    const response: AxiosResponse<ProjectResponseDto[]> = await api.get(
      API_PATHS.PROJECTS,
      { params }
    );
    return response.data;
  },

  getById: async (id: string): Promise<ProjectResponseDto> => {
    const response: AxiosResponse<ProjectResponseDto> = await api.get(
      API_PATHS.PROJECT(id)
    );
    return response.data;
  },

  create: async (data: CreateProjectDto): Promise<ProjectResponseDto> => {
    const normalizedPayload = {
      ...data,
      company_id: data.company_id,
    };
    const response: AxiosResponse<ProjectResponseDto> = await api.post(
      API_PATHS.PROJECTS,
      normalizedPayload
    );
    return response.data;
  },

  update: async (
    id: string,
    data: UpdateProjectDto
  ): Promise<ProjectResponseDto> => {
    const response: AxiosResponse<ProjectResponseDto> = await api.put(
      API_PATHS.PROJECT(id),
      data
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(API_PATHS.PROJECT(id));
  },
};
