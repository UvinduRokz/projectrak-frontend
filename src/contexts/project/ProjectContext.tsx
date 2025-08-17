import { createContext } from "react";
import type {
  ProjectResponseDto,
  CreateProjectDto,
  UpdateProjectDto,
} from "@/shared/types/dto";

export interface ProjectContextType {
  /** Loaded projects for the current scope (company or global) */
  projects: ProjectResponseDto[];

  /** Loading flag for list operations */
  loading: boolean;

  /** Error string (if any) from last operation */
  error?: string | null;

  /** Currently selected project id (or null) */
  selectedProjectId?: string | null;

  /** Set the selected project id (or null to clear) */
  selectProject: (id: string | null) => void;

  /** Load projects, optionally scoped to a companyId */
  loadProjects: (companyId?: string) => Promise<void>;

  /** Refresh current project list (convenience wrapper) */
  refreshProjects: () => Promise<void>;

  /** Create a project and refresh list */
  createProject: (data: CreateProjectDto) => Promise<ProjectResponseDto>;

  /** Update a project and refresh the list (returns updated project) */
  updateProject: (
    id: string,
    data: UpdateProjectDto
  ) => Promise<ProjectResponseDto>;

  /** Delete a project and refresh the list */
  deleteProject: (id: string) => Promise<void>;

  /** Get a project by id from cached list (or undefined) */
  getProjectById: (id: string) => ProjectResponseDto | undefined;
}

/**
 * The context object. Use `useProject()` hook to consume it.
 * Default is undefined — consumer must be wrapped by ProjectProvider.
 */
export const ProjectContext = createContext<ProjectContextType | undefined>(
  undefined
);
