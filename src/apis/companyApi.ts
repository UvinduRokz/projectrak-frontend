import axios, { AxiosResponse } from "axios";
import { API_PATHS } from "../shared/constants/apiPaths";
import {
  CompanyResponseDto,
  UpdateCompanyDto,
  UpsertUserImportConfigDto,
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

export const companyApi = {
  getAll: async (): Promise<CompanyResponseDto[]> => {
    const response: AxiosResponse<CompanyResponseDto[]> = await api.get(
      API_PATHS.COMPANIES
    );
    return response.data;
  },

  getById: async (id: string): Promise<CompanyResponseDto> => {
    const response: AxiosResponse<CompanyResponseDto> = await api.get(
      `${API_PATHS.COMPANIES}/${id}`
    );
    return response.data;
  },

  update: async (
    id: string,
    data: UpdateCompanyDto
  ): Promise<CompanyResponseDto> => {
    const response: AxiosResponse<CompanyResponseDto> = await api.put(
      `${API_PATHS.COMPANIES}/${id}`,
      data
    );
    return response.data;
  },

  upsertUserImportConfig: async (
    id: string,
    data: UpsertUserImportConfigDto
  ): Promise<CompanyResponseDto> => {
    const response: AxiosResponse<CompanyResponseDto> = await api.put(
      API_PATHS.USER_IMPORT_CONFIG(id),
      data
    );
    return response.data;
  },

  syncUsers: async (id: string): Promise<{ message: string }> => {
    const response: AxiosResponse<{ message: string }> = await api.post(
      API_PATHS.SYNC_USERS(id)
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`${API_PATHS.COMPANIES}/${id}`);
  },
};
