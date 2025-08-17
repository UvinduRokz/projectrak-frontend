// Auth DTOs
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

// User DTOs
export interface UserResponseDto {
  id: string;
  username: string;
  email: string;
  role: "admin" | "user";
  company_id: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeResponseDto {
  id: string;
  email: string;
  name: string;
  company_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateEmployeeDto {
  name: string;
  email: string;
  company_id?: string;
}

export interface UpdateEmployeeDto {
  name?: string;
  email?: string;
  company_id?: string;
}

export interface UpdateUserDto {
  username?: string;
  email?: string;
  password?: string;
}

// Company DTOs
export interface CompanyResponseDto {
  id: string;
  name: string;
  domain: string;
  passkey: string;
  user_import_config?: UserImportConfigDto;
  created_at: string;
  updated_at: string;
}

export interface UpdateCompanyDto {
  name?: string;
  domain?: string;
}

export interface UpsertUserImportConfigDto {
  users_endpoint?: string;
  users_name_key?: string;
  users_email_key?: string;
  users_headers_json?: string;
  json_file?: string;
}

export interface UserImportConfigDto {
  id: string;
  company_id: string;
  users_endpoint?: string;
  json_file?: string;
  field_mapping: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface VersionDto {
  id: string;
  version: string;
}

export interface ProjectResponseDto {
  id: string;
  name: string;
  description?: string | null;
  company_id: string;
  created_at: string;
  updated_at: string;

  status: string;
  progress: number;
  team_size: number;
  due_date: string;

  // replaced numeric count with an array of version objects
  versions: VersionDto[];

  tasks: number;
  completed_tasks: number;
}

// Create / Update Project DTOs (accept nested versions/tasks/subtasks)
export interface CreateProjectDto {
  name: string;
  description?: string;
  company_id?: string;
  versions?: CreateVersionDto[]; // optional nested creation
}

export interface UpdateProjectDto {
  name?: string;
  description?: string;
}

// Version DTOs
export interface VersionResponseDto {
  id: string;
  version: string;
  status: "planning" | "in_progress" | "completed" | "cancelled";
  progress: number;
  project_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateVersionDto {
  version: string;
  status: "planning" | "in_progress" | "completed" | "cancelled";
  progress?: number;
  tasks?: CreateTaskDto[]; // allow nested tasks
}

export interface UpdateVersionDto {
  status?: "pending" | "in_progress" | "review" | "completed";
  progress?: number;
}

// Task DTOs
export interface TaskResponseDto {
  id: string;
  title: string;
  category: string;
  priority: "low" | "medium" | "high";
  status: "pending" | "in_progress" | "review" | "completed";
  progress: number;
  estimated_time?: string;
  remaining_time?: string | null;
  due_date?: string | null;
  description?: string | null;
  project_version_id?: string;
  created_at: string;
  updated_at: string;
  subtasks?: SubtaskResponseDto[];
}

export interface CreateTaskDto {
  title: string;
  priority: "low" | "medium" | "high";
  status: "pending" | "in_progress" | "review" | "completed";
  progress?: number;
  estimated_time?: string;
  remaining_time?: string;
  due_date?: string;
  description?: string;

  // allow client to create subtasks along with a task (optional)
  subtasks?: CreateSubtaskDto[];

  // legacy/backwards-compatibility: allow task-level assignments (we migrate these to a placeholder subtask)
  assignments?: CreateAssignmentDto[];
}

export interface UpdateTaskDto {
  title?: string;
  priority?: "low" | "medium" | "high";
  status?: "planning" | "in_progress" | "completed" | "cancelled";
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
  assignments?: AssignmentResponseDto[];
}

export interface CreateSubtaskDto {
  title: string;
  time_estimate?: string;
  completed?: boolean;

  // allow assigning employees when creating a subtask
  assignments?: CreateAssignmentDto[];
}

export interface UpdateSubtaskDto {
  title?: string;
  completed?: boolean;
  time_estimate?: string;
}

// Assignment DTOs
export interface AssignmentResponseDto {
  subtask_id: string;
  employee_id: string;
  assigned_at: string;
}

export interface CreateAssignmentDto {
  employee_id: string;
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
  employee_id: string;
  assigned_subtasks: number;
  completed_subtasks: number;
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

export interface RecentProjectDto {
  id: string;
  name: string;
  description?: string | null;
  latest_progress: number;
  latest_status: string;
  team_size: number;
  updated_at: string; // ISO string
}

export interface VersionStatDto {
  id: string;
  version: string;
  status: string;
  progress: number;
  tasks: number;
  completed: number;
}

export interface TaskDistributionDto {
  category: string;
  count: number;
}

export interface EmployeeCountDto {
  count: number;
}

// Common types
export interface ApiError {
  message: string;
  errors?: string[];
}
