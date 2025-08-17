import { useContext } from "react";
import {
  ProjectContext,
  ProjectContextType,
} from "../contexts/project/ProjectContext";

export function useProject(): ProjectContextType {
  const ctx = useContext(ProjectContext);
  if (!ctx) {
    throw new Error("useProject must be used within a ProjectProvider");
  }
  return ctx;
}
