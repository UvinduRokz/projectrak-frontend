// Projects.tsx
import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
  Plus,
  Search,
  Calendar,
  Users,
  BarChart3,
  Settings,
  FolderOpen,
} from "lucide-react";
import { useProject } from "@/hooks/useProject";
import type { ProjectResponseDto } from "@/shared/types/dto";

interface Project {
  id: string;
  name: string;
  description: string;
  status: "active" | "completed" | "paused" | "planning";
  progress: number;
  teamSize: number;
  dueDate: string;
  createdAt: string;
  versionsArray?: { id?: string; version: string }[]; // optional array
  tasks: number;
  completedTasks: number;
}

interface ProjectsProps {
  onSelectProject: (projectId: string) => void;
  onCreateProject: () => void;
  onEditVersion: (projectId: string, versionId: string) => void;
}

const Projects: React.FC<ProjectsProps> = ({
  onSelectProject,
  onCreateProject,
  onEditVersion,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  // ---------------------------------------------------------------------------
  // Use Project context (if available)
  // ---------------------------------------------------------------------------
  let apiProjects: Project[] = [];
  let loading = false;
  try {
    const projectCtx = useProject();
    loading = projectCtx.loading;
    apiProjects = projectCtx.projects.map((p: ProjectResponseDto) => {
      // p.versions may be an array (preferred) or a number (legacy). normalize to versionsArray.
      let versionsArray: { id?: string; version: string }[] | undefined;
      if (Array.isArray(p.versions)) {
        versionsArray = p.versions.map((v) => ({
          id: v?.id ?? undefined,
          version: v?.version ?? String(v),
        }));
      } else {
        versionsArray = undefined; // fallback — can't list versions
      }

      return {
        id: p.id,
        name: p.name ?? `Project ${p.id}`,
        description: p.description ?? "",
        status: (p.status as Project["status"]) ?? "active",
        progress: (p.progress as number) ?? 0,
        teamSize: (p.team_size ?? 0) as number,
        dueDate: p.due_date ?? p.created_at ?? new Date().toISOString(),
        createdAt: p.created_at ?? new Date().toISOString(),
        versionsArray,
        tasks: p.tasks ?? 0,
        completedTasks: p.completed_tasks ?? 0,
      };
    });
  } catch {
    apiProjects = [];
    loading = false;
  }

  // Which list to show: prefer API projects if present, otherwise mock
  const displayProjects = apiProjects.length > 0 ? apiProjects : [];

  const filteredProjects = displayProjects.filter((project) => {
    const matchesSearch =
      project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      selectedStatus === "all" || project.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  const projectStats = {
    total: displayProjects.length,
    active: displayProjects.filter((p) => p.status === "active").length,
    completed: displayProjects.filter((p) => p.status === "completed").length,
    planning: displayProjects.filter((p) => p.status === "planning").length,
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-primary/20 text-primary border-primary/30";
      case "completed":
        return "bg-green-500/20 text-green-400 border-green-500/30";
      case "paused":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
      case "planning":
        return "bg-blue-500/20 text-blue-400 border-blue-500/30";
      default:
        return "bg-muted/20 text-muted-foreground border-muted/30";
    }
  };

  return (
    <div className="min-h-screen bg-background p-6 animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Company Projects
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage and track all your organization's projects
            </p>
          </div>

          <Button
            onClick={onCreateProject}
            className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:shadow-primary/25"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-card/50 border-border/50 hover:bg-card/70 transition-colors">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Projects
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {projectStats.total}
                  </p>
                </div>
                <FolderOpen className="w-8 h-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/50 border-border/50 hover:bg-card/70 transition-colors">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active</p>
                  <p className="text-2xl font-bold text-primary">
                    {projectStats.active}
                  </p>
                </div>
                <BarChart3 className="w-8 h-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/50 border-border/50 hover:bg-card/70 transition-colors">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-green-400">
                    {projectStats.completed}
                  </p>
                </div>
                <Settings className="w-8 h-8 text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/50 border-border/50 hover:bg-card/70 transition-colors">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Planning</p>
                  <p className="text-2xl font-bold text-blue-400">
                    {projectStats.planning}
                  </p>
                </div>
                <Calendar className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-background/50 border-border/50"
                />
              </div>
              <div className="flex gap-2">
                {["all", "active", "completed", "planning", "paused"].map(
                  (status) => (
                    <Button
                      key={status}
                      variant={
                        selectedStatus === status ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => setSelectedStatus(status)}
                      className={
                        selectedStatus === status
                          ? "bg-primary text-primary-foreground"
                          : ""
                      }
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Button>
                  )
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <Card
              key={project.id}
              className="bg-card/50 border-border/50 hover:bg-card/70 hover:border-primary/30 transition-all duration-300 cursor-pointer group hover:shadow-lg hover:shadow-primary/10"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div
                    className="flex-1"
                    onClick={() => onSelectProject(project.id)}
                  >
                    <CardTitle className="text-lg text-foreground group-hover:text-primary transition-colors">
                      {project.name}
                    </CardTitle>
                    <CardDescription className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {project.description}
                    </CardDescription>
                  </div>
                  <Badge className={`ml-2 ${getStatusColor(project.status)}`}>
                    {project.status}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Progress */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="text-foreground font-medium">
                      {project.progress}%
                    </span>
                  </div>
                  <Progress value={project.progress} className="h-2" />
                </div>

                {/* Project Stats */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Team:</span>
                    <span className="text-foreground font-medium">
                      {project.teamSize}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Tasks:</span>
                    <span className="text-foreground font-medium">
                      {project.completedTasks}/{project.tasks}
                    </span>
                  </div>
                </div>

                {/* Due Date */}
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Due:</span>
                  <span className="text-foreground font-medium">
                    {new Date(project.dueDate).toLocaleDateString()}
                  </span>
                </div>

                {/* version list / updater area (bottom of card) */}
                <div className="pt-4 border-t border-muted/20">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-sm font-medium text-muted-foreground">
                      Versions
                    </div>
                    <div className="text-xs text-muted-foreground">Update</div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {project.versionsArray &&
                    project.versionsArray.length > 0 ? (
                      project.versionsArray.map((v) => (
                        <Button
                          key={v.version + (v.id ?? "")}
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            onEditVersion(project.id, v.id ?? v.version)
                          }
                        >
                          {v.version}
                        </Button>
                      ))
                    ) : (
                      <div className="text-sm text-muted-foreground">
                        No versions available
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <Button
                      className="w-full bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary border border-primary/30 group-hover:bg-primary group-hover:text-primary-foreground transition-all"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProject(project.id);
                      }}
                    >
                      Open Dashboard
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredProjects.length === 0 && (
          <Card className="bg-card/50 border-border/50">
            <CardContent className="p-8 text-center">
              <FolderOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">
                No projects found
              </h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery
                  ? "Try adjusting your search criteria"
                  : "Create your first project to get started"}
              </p>
              <Button
                onClick={onCreateProject}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Project
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Projects;
