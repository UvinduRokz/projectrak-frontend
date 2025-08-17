import React, { useCallback, useState } from "react";
import type { ReactNode } from "react";
import { ProjectContext } from "./ProjectContext";
import { projectApi } from "@/apis/projectApi";
import type {
  ProjectResponseDto,
  CreateProjectDto,
  UpdateProjectDto,
} from "@/shared/types/dto";

interface Props {
  children: ReactNode;
}

/**
 * ProjectProvider — implements project list management and selection.
 * - Keeps an in-memory list of projects
 * - Provides helpers to load/create/update/delete projects via projectApi
 * - Stores selectedProjectId
 *
 * Usage: wrap the authenticated app area with <ProjectProvider>...</ProjectProvider>
 */
export const ProjectProvider: React.FC<Props> = ({ children }) => {
  const [projects, setProjects] = useState<ProjectResponseDto[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null
  );

  const loadProjects = useCallback(async (companyId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectApi.getAll(companyId);
      setProjects(data);
    } catch (err) {
      console.error("ProjectProvider.loadProjects error:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load projects"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshProjects = useCallback(async () => {
    // convenience to reload without specifying companyId. caller may call loadProjects(companyId) explicitly
    await loadProjects();
  }, [loadProjects]);

  const selectProject = useCallback((id: string | null) => {
    setSelectedProjectId(id);
  }, []);

  const createProject = useCallback(
    async (data: CreateProjectDto): Promise<ProjectResponseDto> => {
      setLoading(true);
      setError(null);
      try {
        const created = await projectApi.create(data);
        // append to list (server is source-of-truth — prefer reloading; but append for speed)
        setProjects((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        console.error("ProjectProvider.createProject error:", err);
        setError(
          err?.response?.data?.message || err?.message || "Create failed"
        );
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const updateProject = useCallback(
    async (id: string, data: UpdateProjectDto): Promise<ProjectResponseDto> => {
      setLoading(true);
      setError(null);
      try {
        const updated = await projectApi.update(id, data);
        setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
        return updated;
      } catch (err) {
        console.error("ProjectProvider.updateProject error:", err);
        setError(
          err?.response?.data?.message || err?.message || "Update failed"
        );
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const deleteProject = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      await projectApi.delete(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      // if deleted project was selected, clear selection
      setSelectedProjectId((prev) => (prev === id ? null : prev));
    } catch (err) {
      console.error("ProjectProvider.deleteProject error:", err);
      setError(err?.response?.data?.message || err?.message || "Delete failed");
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getProjectById = useCallback(
    (id: string) => projects.find((p) => p.id === id),
    [projects]
  );

  const ctxValue = {
    projects,
    loading,
    error,
    selectedProjectId,
    selectProject,
    loadProjects,
    refreshProjects,
    createProject,
    updateProject,
    deleteProject,
    getProjectById,
  };

  return (
    <ProjectContext.Provider value={ctxValue}>
      {children}
    </ProjectContext.Provider>
  );
};
