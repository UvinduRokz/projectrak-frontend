import axios, { AxiosResponse } from "axios";
import { API_PATHS } from "../shared/constants/apiPaths";
import { PrmResponseDto, CreatePrmDto } from "../shared/types/dto";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const prmApi = {
  getAll: async (companyId?: string): Promise<PrmResponseDto[]> => {
    // Prefer provided companyId, fallback to claim in token
    let finalCompanyId = companyId;
    if (!finalCompanyId) {
      const token = localStorage.getItem("access_token");
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split(".")[1]));
          finalCompanyId = payload?.companyId;
        } catch {
          // fail silently
        }
      }
    }

    const params = finalCompanyId ? { companyId: finalCompanyId } : {};
    const response: AxiosResponse<PrmResponseDto[]> = await api.get(
      API_PATHS.PRMS,
      { params }
    );
    return response.data;
  },

  getById: async (id: string): Promise<PrmResponseDto> => {
    const response: AxiosResponse<PrmResponseDto> = await api.get(
      API_PATHS.PRM(id)
    );
    return response.data;
  },

  upload: async (data: CreatePrmDto, file: File): Promise<PrmResponseDto> => {
    const formData = new FormData();
    formData.append("company_id", data.company_id);
    formData.append("file", file);

    const response: AxiosResponse<PrmResponseDto> = await api.post(
      API_PATHS.PRMS,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(API_PATHS.PRM(id));
  },
};
