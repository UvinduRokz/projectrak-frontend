// Authentication DTOs
export interface RegisterDto {
  username: string;
  email: string;
  password: string;
  company_name: string;
  company_domain: string;
  company_passkey: string;
  import_config?: UpsertUserImportConfigDto;
}

export interface LoginDto {
  username: string;
  password: string;
}

export interface EmployeeLoginDto {
  email: string;
  passkey: string;
}

export interface AuthResponseDto {
  access_token: string;
  user: UserResponseDto | EmployeeResponseDto;
}

export interface UserResponseDto {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'employee';
  company_id: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeResponseDto {
  id: string;
  email: string;
  role: 'employee';
  company_id: string;
  created_at: string;
  updated_at: string;
}

// Company DTOs
export interface CompanyResponseDto {
  id: string;
  name: string;
  domain: string;
  passkey: string;
  created_at: string;
  updated_at: string;
}

export interface UpdateCompanyDto {
  name?: string;
  domain?: string;
}

export interface UpsertUserImportConfigDto {
  api_endpoint?: string;
  json_file?: File;
  mapping_config?: Record<string, string>;
}

// Project DTOs
export interface ProjectResponseDto {
  id: string;
  name: string;
  description?: string;
  company_id: string;
  created_at: string;
  updated_at: string;
  versions?: VersionResponseDto[];
}

export interface CreateProjectDto {
  name: string;
  description?: string;
}

export interface UpdateProjectDto {
  name?: string;
  description?: string;
}

// Version DTOs
export interface VersionResponseDto {
  id: string;
  version: string;
  status: 'planned' | 'in_progress' | 'completed' | 'on_hold';
  progress: number;
  project_id: string;
  created_at: string;
  updated_at: string;
  tasks?: TaskResponseDto[];
}

export interface CreateVersionDto {
  version: string;
  status: 'planned' | 'in_progress' | 'completed' | 'on_hold';
  progress?: number;
}

export interface UpdateVersionDto {
  status?: 'planned' | 'in_progress' | 'completed' | 'on_hold';
  progress?: number;
}

// Task DTOs
export interface TaskResponseDto {
  id: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'in_review' | 'completed';
  progress: number;
  estimated_time?: string;
  remaining_time?: string;
  due_date?: string;
  version_id: string;
  created_at: string;
  updated_at: string;
  subtasks?: SubtaskResponseDto[];
  assignees?: AssignmentResponseDto[];
}

export interface CreateTaskDto {
  title: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'in_review' | 'completed';
  progress?: number;
  estimated_time?: string;
  remaining_time?: string;
  due_date?: string;
  description?: string;
}

export interface UpdateTaskDto {
  title?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  status?: 'pending' | 'in_progress' | 'in_review' | 'completed';
  progress?: number;
  estimated_time?: string;
  remaining_time?: string;
  due_date?: string;
  description?: string;
}

// Subtask DTOs
export interface SubtaskResponseDto {
  id: string;
  title: string;
  completed: boolean;
  time_estimate?: string;
  task_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSubtaskDto {
  title: string;
  time_estimate?: string;
}

export interface UpdateSubtaskDto {
  title?: string;
  completed?: boolean;
  time_estimate?: string;
}

// Assignment DTOs
export interface AssignmentResponseDto {
  task_id: string;
  user_id: string;
  assigned_at: string;
  user?: UserResponseDto;
}

export interface CreateAssignmentDto {
  user_id: string;
}

// PRM DTOs
export interface PrmResponseDto {
  id: string;
  company_id: string;
  filename: string;
  file_path: string;
  uploaded_by: string;
  uploaded_at: string;
}

export interface CreatePrmDto {
  company_id: string;
}

// Dashboard DTOs
export interface DashboardOverviewDto {
  total_companies: number;
  total_projects: number;
  total_versions: number;
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
}

export interface UserProgressDto {
  user_id: string;
  assigned_tasks: number;
  completed_tasks: number;
  completion_rate: number;
}

export interface ProjectOverviewDto {
  project_id: string;
  versions: number;
  tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  pending_tasks: number;
}