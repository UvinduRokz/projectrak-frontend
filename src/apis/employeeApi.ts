import axios, { AxiosResponse, AxiosRequestHeaders } from "axios";
import { API_PATHS } from "../shared/constants/apiPaths";
import {
  EmployeeResponseDto,
  CreateEmployeeDto,
  UpdateEmployeeDto,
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

export const employeeApi = {
  getAll: async (companyId?: string): Promise<EmployeeResponseDto[]> => {
    let url = API_PATHS.EMPLOYEES;
    if (companyId) {
      url += `?companyId=${companyId}`;
    }
    const response: AxiosResponse<EmployeeResponseDto[]> = await api.get(url);
    return response.data;
  },

  getById: async (id: string): Promise<EmployeeResponseDto> => {
    const response: AxiosResponse<EmployeeResponseDto> = await api.get(
      API_PATHS.EMPLOYEE(id)
    );
    return response.data;
  },

  create: async (data: CreateEmployeeDto): Promise<EmployeeResponseDto> => {
    const payload = {
      ...data,
      company_id: data.company_id,
    };
    const response: AxiosResponse<EmployeeResponseDto> = await api.post(
      API_PATHS.EMPLOYEES,
      payload
    );
    return response.data;
  },

  update: async (
    id: string,
    data: UpdateEmployeeDto
  ): Promise<EmployeeResponseDto> => {
    const payload = {
      ...data,
      company_id: data.company_id,
    };
    const response: AxiosResponse<EmployeeResponseDto> = await api.put(
      API_PATHS.EMPLOYEE(id),
      payload
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(API_PATHS.EMPLOYEE(id));
  },
};

export default employeeApi;
