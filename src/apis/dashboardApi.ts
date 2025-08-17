import axios, { AxiosResponse } from "axios";
import { API_PATHS } from "@/shared/constants/apiPaths";
import type {
  DashboardOverviewDto,
  UserProgressDto,
  ProjectOverviewDto,
  RecentProjectDto,
  VersionStatDto,
  TaskDistributionDto,
  EmployeeCountDto,
} from "@/shared/types/dto";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const dashboardApi = {
  getOverview: async (): Promise<DashboardOverviewDto> => {
    const response: AxiosResponse<DashboardOverviewDto> = await api.get(
      API_PATHS.DASHBOARD_OVERVIEW
    );
    return response.data;
  },

  getUserProgress: async (userId: string): Promise<UserProgressDto> => {
    const response: AxiosResponse<UserProgressDto> = await api.get(
      API_PATHS.USER_PROGRESS(userId)
    );
    return response.data;
  },

  getProjectOverview: async (
    projectId: string
  ): Promise<ProjectOverviewDto> => {
    const response: AxiosResponse<ProjectOverviewDto> = await api.get(
      API_PATHS.PROJECT_OVERVIEW(projectId)
    );
    return response.data;
  },

  // NEW
  getRecentProjects: async (limit = 5): Promise<RecentProjectDto[]> => {
    const response: AxiosResponse<RecentProjectDto[]> = await api.get(
      API_PATHS.DASHBOARD_RECENT_PROJECTS,
      { params: { limit } }
    );
    return response.data;
  },

  getProjectVersions: async (projectId: string): Promise<VersionStatDto[]> => {
    const response: AxiosResponse<VersionStatDto[]> = await api.get(
      API_PATHS.DASHBOARD_PROJECT_VERSIONS(projectId)
    );
    return response.data;
  },

  getTaskDistribution: async (
    projectId?: string
  ): Promise<TaskDistributionDto[]> => {
    const response: AxiosResponse<TaskDistributionDto[]> = await api.get(
      API_PATHS.DASHBOARD_TASK_DISTRIBUTION,
      { params: projectId ? { projectId } : undefined }
    );
    return response.data;
  },

  getEmployeeCount: async (companyId?: string): Promise<EmployeeCountDto> => {
    const response: AxiosResponse<EmployeeCountDto> = await api.get(
      API_PATHS.DASHBOARD_EMPLOYEE_COUNT,
      { params: companyId ? { companyId } : undefined }
    );
    return response.data;
  },
};
