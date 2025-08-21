import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Users, CheckCircle, AlertCircle, FolderOpen } from "lucide-react";
import { dashboardApi } from "@/apis/dashboardApi";
import taskApi from "@/apis/taskApi";
import type {
  DashboardOverviewDto,
  TaskDistributionDto,
  VersionStatDto,
  TaskResponseDto,
  SubtaskResponseDto,
  CategorizedTasksResponseDto,
} from "@/shared/types/dto";
import { useProject } from "@/hooks/useProject";
import { useAuth } from "@/hooks/useAuth";

import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart";
import * as Recharts from "recharts";
import VersionTree from "@/components/VersionTree";

const VersionsSidebar: React.FC<{
  versions: VersionStatDto[];
  selectedVersionId?: string | null;
  onSelect: (versionId: string) => void;
  loading?: boolean;
}> = ({ versions, selectedVersionId, onSelect, loading }) => {
  return (
    <div className="w-96 bg-card border-r border-border h-screen overflow-y-auto">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <h2 className="text-lg font-semibold text-foreground mb-1">
          Project Versions
        </h2>
        <p className="text-sm text-muted-foreground">
          Select a version to view details
        </p>
      </div>

      {/* Version Tree */}
      <div className="p-4">
        <VersionTree
          versions={versions}
          selectedVersionId={selectedVersionId}
          onSelect={onSelect}
          loading={loading}
        />
      </div>
    </div>
  );
};

const Dashboard: React.FC = () => {
  const [overview, setOverview] = useState<DashboardOverviewDto | null>(null);
  const [categorizedTasks, setCategorizedTasks] = useState<
    CategorizedTasksResponseDto[]
  >([]);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [versions, setVersions] = useState<VersionStatDto[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [versionsLoading, setVersionsLoading] = useState(false);

  const [recentTasks, setRecentTasks] = useState<TaskResponseDto[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);

  const [page, setPage] = useState(1);
  const pageSize = 5;

  const projectCtx = useProject();
  const { user } = useAuth();
  const projectId: string | undefined =
    projectCtx?.selectedProjectId ?? undefined;

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const ov = await dashboardApi.getOverview();
        setOverview(ov);
        const companyId = user?.company_id;
        if (companyId && selectedVersionId) {
          const categorizedRaw = await taskApi.getTasksByCategory(companyId);
          if (Array.isArray(categorizedRaw)) {
            setCategorizedTasks(categorizedRaw);
          } else {
            setCategorizedTasks([]);
          }
        } else {
          setCategorizedTasks([]);
        }
      } catch (err) {
        console.error("Failed to load dashboard data", err);
      } finally {
        setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [user?.company_id, selectedVersionId]);

  useEffect(() => {
    if (!projectId) {
      setVersions([]);
      setSelectedVersionId(null);
      return;
    }

    let mounted = true;
    setVersionsLoading(true);

    (async () => {
      try {
        const rows = await dashboardApi.getProjectVersions(projectId);
        if (!mounted) return;

        const storedVersion = localStorage.getItem(
          "dashboard_selected_version"
        );

        setVersions(rows);

        setSelectedVersionId((prev) => {
          if (prev) return prev;
          if (storedVersion && rows.some((r) => r.id === storedVersion)) {
            return storedVersion;
          }
          return rows?.[0]?.id ?? null;
        });

        if (storedVersion) {
          localStorage.removeItem("dashboard_selected_version");
        }
      } catch (err) {
        console.error("Failed loading versions", err);
        if (mounted) {
          setVersions([]);
          setSelectedVersionId(null);
        }
      } finally {
        if (mounted) setVersionsLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [projectId]);

  useEffect(() => {
    if (!selectedVersionId) {
      setRecentTasks([]);
      setPage(1);
      return;
    }

    let mounted = true;
    setTasksLoading(true);

    (async () => {
      try {
        const tasks = await taskApi.getByVersion(selectedVersionId);
        if (!mounted) return;

        // Filter to tasks updated within the last 7 days
        const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const recent = tasks
          .slice()
          .filter((t) => {
            if (!t.updated_at) return false;
            const d = new Date(t.updated_at).getTime();
            return d >= oneWeekAgo;
          })
          .sort(
            (a, b) =>
              new Date(b.updated_at).getTime() -
              new Date(a.updated_at).getTime()
          );

        if (!mounted) return;
        setRecentTasks(recent);
        setPage(1); // reset to first page when version changes
      } catch (err) {
        console.error("Failed loading tasks for version", err);
        if (mounted) setRecentTasks([]);
      } finally {
        if (mounted) setTasksLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [selectedVersionId]);

  const selectedVersion = useMemo(
    () => versions.find((v) => v.id === selectedVersionId) ?? null,
    [versions, selectedVersionId]
  );

  const progressHistory = useMemo(
    () =>
      versions
        .slice()
        .reverse()
        .map((v) => ({
          version: v.version,
          progress: Number(v.progress ?? 0),
        })),
    [versions]
  );

  const [employeeCount, setEmployeeCount] = useState<number | null>(null);

  useEffect(() => {
    // Fetch employee count for dashboard stats
    let mounted = true;
    dashboardApi
      .getEmployeeCount()
      .then((data) => {
        if (mounted) setEmployeeCount(data.count ?? null);
      })
      .catch(() => {
        if (mounted) setEmployeeCount(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // For bar chart: single-row with two keys so we can render two Bars side-by-side
  const tasksBarData = selectedVersion
    ? [
        {
          name: selectedVersion.version,
          tasks: selectedVersion.tasks,
          completed: selectedVersion.completed,
        },
      ]
    : [];

  // Derived: filter & paginate recent tasks
  const recentTasksFiltered = useMemo(() => recentTasks, [recentTasks]);
  const totalRecent = recentTasksFiltered.length;
  const totalPages = Math.max(1, Math.ceil(totalRecent / pageSize));

  // ensure current page is within bounds
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginatedTasks = useMemo(() => {
    const start = (page - 1) * pageSize;
    return recentTasksFiltered.slice(start, start + pageSize);
  }, [recentTasksFiltered, page]);

  // Compute version-specific stats from tasks for selected version
  const versionTasks = useMemo(() => recentTasksFiltered, [recentTasksFiltered]);
  const completedTasksCount = versionTasks.filter(
    (t) => t.status?.toLowerCase() === "completed"
  ).length;
  const pendingTasksCount = versionTasks.filter(
    (t) => t.status?.toLowerCase() === "pending"
  ).length;
  const teamMemberIds = useMemo(() => {
    const ids = new Set<string>();
    versionTasks.forEach((task) => {
      // Only aggregate from subtask-level assignments
      if (Array.isArray(task.subtasks)) {
        task.subtasks.forEach((sub) => {
          if (Array.isArray(sub.assignments)) {
            sub.assignments.forEach((a) => {
              if (a?.employee_id) ids.add(a.employee_id);
              // If you expect other keys, add them here
            });
          }
        });
      }
    });
    return Array.from(ids);
  }, [versionTasks]);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar with better design */}
      <VersionsSidebar
        versions={versions}
        selectedVersionId={selectedVersionId}
        onSelect={(id) => setSelectedVersionId(id)}
        loading={versionsLoading}
      />

      {/* Main content with full width utilization */}
      <div className="flex-1 overflow-hidden">
        <div className="h-full p-4 lg:p-6 space-y-6 max-w-none">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">
                Project Dashboard
              </h1>
              <p className="text-muted-foreground text-sm lg:text-base">
                Monitor your project progress and team performance
              </p>
            </div>
          </div>

          {/* Stats Grid - Only real API data, no mock/trend */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
            <Card className="p-4 lg:p-6 hover:shadow-lg transition-all duration-200">
              <div className="flex items-center justify-between mb-2">
                <FolderOpen className="h-5 w-5 text-primary" />
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-foreground">
                  {overview ? overview.total_projects : "—"}
                </div>
                <div className="text-sm text-muted-foreground">
                  Active Projects
                </div>
              </div>
            </Card>
            <Card className="p-4 lg:p-6 hover:shadow-lg transition-all duration-200">
              <div className="flex items-center justify-between mb-2">
                <Users className="h-5 w-5 text-info" />
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-foreground">
                  {teamMemberIds.length}
                </div>
                <div className="text-sm text-muted-foreground">Team Members</div>
              </div>
            </Card>
            <Card className="p-4 lg:p-6 hover:shadow-lg transition-all duration-200">
              <div className="flex items-center justify-between mb-2">
                <CheckCircle className="h-5 w-5 text-success" />
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-foreground">
                  {completedTasksCount}
                </div>
                <div className="text-sm text-muted-foreground">Completed Tasks</div>
              </div>
            </Card>
            <Card className="p-4 lg:p-6 hover:shadow-lg transition-all duration-200">
              <div className="flex items-center justify-between mb-2">
                <AlertCircle className="h-5 w-5 text-warning" />
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-foreground">
                  {pendingTasksCount}
                </div>
                <div className="text-sm text-muted-foreground">Pending Issues</div>
              </div>
            </Card>
          </div>

          {/* Main Content Grid - Better space utilization */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Main Content - Takes more space */}
            <div className="lg:col-span-3 space-y-6">
              {/* RECENT TASKS (replaces Recent Projects) */}
              <Card className="card-gradient border-border/50">
                <CardHeader>
                  <CardTitle className="text-foreground">
                    Recent Tasks
                  </CardTitle>
                  <CardDescription>
                    Most recent tasks for selected version{" "}
                    {selectedVersion ? `(${selectedVersion.version})` : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {tasksLoading ? (
                    <div className="text-sm text-muted-foreground">
                      Loading…
                    </div>
                  ) : totalRecent === 0 ? (
                    <div className="text-sm text-muted-foreground">
                      No recent tasks for this version
                    </div>
                  ) : (
                    <>
                      {paginatedTasks.map((task) => (
                        <div key={task.id} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <h4 className="font-medium text-foreground">
                              {task.title}
                            </h4>
                            <div className="flex items-center space-x-2">
                              <Badge
                                variant={
                                  task.status === "completed" ||
                                  task.status === "completed".toLowerCase()
                                    ? "default"
                                    : "secondary"
                                }
                              >
                                {task.status || "unknown"}
                              </Badge>
                              <span className="text-sm text-muted-foreground">
                                {task.subtasks?.length ?? 0} subtasks
                              </span>
                            </div>
                          </div>

                          <Progress value={task.progress} className="h-2" />
                          <div className="text-sm text-muted-foreground">
                            {task.progress}% complete • Updated{" "}
                            {new Date(task.updated_at).toLocaleString()}
                          </div>
                          {task.description ? (
                            <div className="text-sm text-muted-foreground line-clamp-2">
                              {task.description}
                            </div>
                          ) : null}
                        </div>
                      ))}

                      {/* Pagination controls */}
                      <div className="flex items-center justify-between mt-3">
                        <div className="text-sm text-muted-foreground">
                          Showing{" "}
                          {Math.min((page - 1) * pageSize + 1, totalRecent)}-
                          {Math.min(page * pageSize, totalRecent)} of{" "}
                          {totalRecent}
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            className={`px-3 py-1 rounded-md border text-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page <= 1}
                          >
                            Previous
                          </button>

                          <div className="hidden sm:flex items-center space-x-1">
                            {Array.from({ length: totalPages }).map((_, i) => {
                              const pageNum = i + 1;
                              return (
                                <button
                                  key={pageNum}
                                  onClick={() => setPage(pageNum)}
                                  className={`px-2 py-1 rounded-md text-sm border ${
                                    pageNum === page
                                      ? "bg-muted text-foreground"
                                      : ""
                                  }`}
                                >
                                  {pageNum}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            className={`px-3 py-1 rounded-md border text-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                            onClick={() =>
                              setPage((p) => Math.min(totalPages, p + 1))
                            }
                            disabled={page >= totalPages}
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Task Distribution */}
              <Card className="card-gradient border-border/50">
                <CardHeader>
                  <CardTitle className="text-foreground">Task Distribution</CardTitle>
                  <CardDescription>Breakdown by category, expandable</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {loading ? (
                    <div className="text-sm text-muted-foreground py-4">Loading…</div>
                  ) : categorizedTasks.length === 0 ? (
                    <div className="text-sm text-muted-foreground py-4">No tasks found</div>
                  ) : (
                    categorizedTasks.map((cat, idx) => {
                      const colorClass =
                        idx === 0
                          ? "bg-primary"
                          : idx === 1
                          ? "bg-info"
                          : idx === 2
                          ? "bg-warning"
                          : "bg-success";
                      // Filter tasks by selectedVersionId
                      const filteredTasks = cat.tasks.filter(
                        (task) => task.project_version_id === selectedVersionId
                      );
                      return (
                        <div key={cat.category} className="mb-6">
                          <div
                            className="flex items-center justify-between cursor-pointer py-3"
                            onClick={() =>
                              setExpandedCategory(
                                expandedCategory === cat.category ? null : cat.category
                              )
                            }
                          >
                            <div className="flex items-center space-x-3">
                              <div className={`w-3 h-3 rounded-full ${colorClass}`} />
                              <span className="font-medium text-foreground">
                                {cat.category}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm text-muted-foreground">
                                {filteredTasks.length} tasks
                              </span>
                              <button className="text-xs px-2 py-1 border rounded">
                                {expandedCategory === cat.category ? "Collapse" : "Expand"}
                              </button>
                            </div>
                          </div>
                          {expandedCategory === cat.category && (
                            <div className="ml-6 mt-4 space-y-4">
                              {filteredTasks.length > 0 ? (
                                filteredTasks.map((task) => (
                                  <div key={task.id} className="border rounded p-4 bg-muted/50 mb-4">
                                    <div
                                      className="flex justify-between items-center cursor-pointer py-2"
                                      onClick={() =>
                                        setExpandedTask(
                                          expandedTask === task.id ? null : task.id
                                        )
                                      }
                                    >
                                      <div>
                                        <span className="font-semibold text-foreground">
                                          {task.title}
                                        </span>
                                        <span className="ml-2 text-xs text-muted-foreground">
                                          ({task.status})
                                        </span>
                                      </div>
                                      <div className="flex items-center space-x-2">
                                        <Progress
                                          value={task.progress}
                                          className="h-2 w-24"
                                        />
                                        <span className="text-xs">
                                          {task.progress}%
                                        </span>
                                        <button className="text-xs px-2 py-1 border rounded">
                                          {expandedTask === task.id
                                            ? "Hide subtasks"
                                            : "Show subtasks"}
                                        </button>
                                      </div>
                                    </div>
                                    {expandedTask === task.id && (
                                      <div className="ml-4 mt-3 space-y-3">
                                        {task.subtasks && task.subtasks.length > 0 ? (
                                          task.subtasks.map((sub) => (
                                            <div key={sub.id} className="flex items-center space-x-2 py-1">
                                              <span className="text-sm text-foreground">
                                                {sub.title}
                                              </span>
                                              <Badge variant={sub.completed ? "default" : "secondary"}>
                                                {sub.completed ? "completed" : "pending"}
                                              </Badge>
                                            </div>
                                          ))
                                        ) : (
                                          <div className="text-xs text-muted-foreground py-2">No subtasks</div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                ))
                              ) : (
                                <div className="text-xs text-muted-foreground py-2">No tasks</div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right column - Takes less space but still substantial */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="card-gradient border-border/50">
                <CardHeader>
                  <CardTitle className="text-foreground">
                    Version Analytics
                  </CardTitle>
                  <CardDescription>
                    Analytics for selected version{" "}
                    {selectedVersion ? `(${selectedVersion.version})` : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-lg font-bold text-foreground">
                        {selectedVersion ? `${selectedVersion.progress}%` : "—"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Progress
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-foreground">
                        {selectedVersion ? `${selectedVersion.tasks}` : "—"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Total Tasks
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-foreground">
                        {selectedVersion ? `${selectedVersion.completed}` : "—"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Completed
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-foreground">
                        {selectedVersion
                          ? `${Math.round(
                              (selectedVersion.completed /
                                Math.max(1, selectedVersion.tasks)) *
                                100
                            )}%`
                          : "—"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Completion Rate
                      </div>
                    </div>
                  </div>

                  {/* Progress history */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-sm font-medium text-muted-foreground">
                        Progress history
                      </div>
                      <div className="text-xs text-muted-foreground">
                        By version
                      </div>
                    </div>

                    <ChartContainer
                      id="version-progress"
                      config={{
                        progress: { color: "var(--color-progress, #3b82f6)" },
                      }}
                      className="h-64 !aspect-auto"
                    >
                      <Recharts.LineChart
                        data={progressHistory}
                        margin={{ top: 10, right: 12, bottom: 0, left: 0 }}
                      >
                        <Recharts.XAxis
                          dataKey="version"
                          tick={{ fontSize: 11 }}
                        />
                        <Recharts.YAxis
                          domain={[0, 100]}
                          tick={{ fontSize: 11 }}
                        />
                        <Recharts.Tooltip content={<ChartTooltipContent />} />
                        <Recharts.Line
                          type="monotone"
                          dataKey="progress"
                          stroke="var(--color-progress, #3b82f6)"
                          strokeWidth={2}
                          dot={{ r: 3 }}
                        />
                        <Recharts.CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#eee"
                        />
                      </Recharts.LineChart>
                    </ChartContainer>
                  </div>

                  {/* Tasks vs Completed (two bars) */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-sm font-medium text-muted-foreground">
                        Tasks vs Completed
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Selected version
                      </div>
                    </div>

                    <ChartContainer
                      id="version-tasks"
                      config={{
                        tasks: { color: "var(--color-tasks, #10b981)" },
                        completed: { color: "var(--color-completed, #06b6d4)" },
                      }}
                      className="h-64 !aspect-auto"
                    >
                      <Recharts.BarChart
                        data={tasksBarData}
                        margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
                      >
                        <Recharts.XAxis
                          dataKey="name"
                          tick={{ fontSize: 11 }}
                        />
                        <Recharts.YAxis tick={{ fontSize: 11 }} />
                        <Recharts.Tooltip content={<ChartTooltipContent />} />
                        {/* two Bars for side-by-side comparison */}
                        <Recharts.Bar
                          dataKey="tasks"
                          name="Tasks"
                          fill="var(--color-tasks, #10b981)"
                        />
                        <Recharts.Bar
                          dataKey="completed"
                          name="Completed"
                          fill="var(--color-completed, #06b6d4)"
                        />
                      </Recharts.BarChart>
                    </ChartContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
