export const API_PATHS = {
  // Auth endpoints
  AUTH: "/api/auth",
  LOGIN: "/api/auth/login",
  EMPLOYEE_LOGIN: "/api/auth/employee-login",
  REGISTER: "/api/auth/register",
  ME: "/api/auth/me",
  EMPLOYEE_ME: "/api/auth/employee-me",
  LOGOUT: "/api/auth/logout",

  // Companies
  COMPANIES: "/api/companies",
  SYNC_USERS: (id: string) => `/api/companies/${id}/sync-users`,
  USER_IMPORT_CONFIG: (id: string) => `/api/companies/${id}/user-import-config`,

  // Users
  USERS: "/api/users",
  USER: (id: string) => `/api/users/${id}`,

  // Projects
  PROJECTS: "/api/projects",
  PROJECT: (id: string) => `/api/projects/${id}`,

  // Versions
  PROJECT_VERSIONS: (projectId: string) =>
    `/api/projects/${projectId}/versions`,
  VERSION: (id: string) => `/api/versions/${id}`,

  // Tasks
  VERSION_TASKS: (versionId: string) => `/api/versions/${versionId}/tasks`,
  TASK: (id: string) => `/api/tasks/${id}`,
  BASE_TASK: "/api/tasks",
  MY_TASKS: "/api/tasks/me",
  CATEGORIZED_TASKS: "/api/tasks/by-category",

  // Subtasks
  TASK_SUBTASKS: (taskId: string) => `/api/tasks/${taskId}/subtasks`,
  SUBTASK: (id: string) => `/api/tasks/subtasks/${id}`,

  // Assignments
  TASK_ASSIGNEES: (subtaskId: string) => `/api/subtasks/${subtaskId}/assignees`,
  ASSIGN_TASK: (subtaskId: string) => `/api/subtasks/${subtaskId}/assign`,
  UNASSIGN_TASK: (subtaskId: string, employeeId: string) =>
    `/api/subtasks/${subtaskId}/unassign/${employeeId}`,

  // PRMs
  PRMS: "/api/prms",
  PRM: (id: string) => `/api/prms/${id}`,

  // Dashboard
  DASHBOARD_OVERVIEW: "/api/dashboards/overview",
  USER_PROGRESS: (userId: string) => `/api/dashboards/user-progress/${userId}`,
  PROJECT_OVERVIEW: (projectId: string) =>
    `/api/dashboards/project/${projectId}`,

  // NEW dashboard endpoints
  DASHBOARD_RECENT_PROJECTS: "/api/dashboards/recent-projects",
  DASHBOARD_PROJECT_VERSIONS: (projectId: string) =>
    `/api/dashboards/project-versions/${projectId}`,
  DASHBOARD_TASK_DISTRIBUTION: "/api/dashboards/task-distribution",
  DASHBOARD_EMPLOYEE_COUNT: "/api/dashboards/employees/count",

  // Employees
  EMPLOYEES: "/api/employees",
  EMPLOYEE: (id: string) => `/api/employees/${id}`,
} as const;
