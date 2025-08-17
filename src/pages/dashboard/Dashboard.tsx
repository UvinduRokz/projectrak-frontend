import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Download,
  FolderOpen,
} from "lucide-react";
import { dashboardApi } from "@/apis/dashboardApi";
import type {
  DashboardOverviewDto,
  RecentProjectDto,
  TaskDistributionDto,
  VersionStatDto,
} from "@/shared/types/dto";
import { useProject } from "@/hooks/useProject";

import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
} from "@/components/ui/sidebar";

import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart";
import * as Recharts from "recharts";

/**
 * VersionsSidebar
 * - Uses your Sidebar primitives
 * - Leaves styling to existing tokens/classes
 */
const VersionsSidebar: React.FC<{
  versions: VersionStatDto[];
  selectedVersionId?: string | null;
  onSelect: (versionId: string) => void;
  loading?: boolean;
}> = ({ versions, selectedVersionId, onSelect, loading }) => {
  return (
    <Sidebar side="left" variant="sidebar" collapsible="icon" className="z-20">
      <SidebarContent>
        <SidebarHeader>
          <div className="flex items-center justify-between px-2">
            <div className="text-sm font-medium text-sidebar-foreground/90">
              Versions
            </div>
            <div className="text-xs text-muted-foreground">Select</div>
          </div>
        </SidebarHeader>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel asChild>
            <div className="text-xs font-medium text-sidebar-foreground/60 px-2">
              Release History
            </div>
          </SidebarGroupLabel>

          <SidebarMenu>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <SidebarMenuItem key={i}>
                  <div className="rounded-md h-8 flex items-center gap-2 px-3">
                    <div className="h-3 w-3 rounded bg-muted" />
                    <div className="h-3 w-24 rounded bg-muted/70" />
                  </div>
                </SidebarMenuItem>
              ))
            ) : versions.length === 0 ? (
              <SidebarMenuItem>
                <div className="p-2 text-sm text-muted-foreground">
                  No versions available
                </div>
              </SidebarMenuItem>
            ) : (
              versions.map((v) => {
                const isActive = selectedVersionId === v.id;
                const statusLabel = v.status ?? "unknown";
                const statusColor =
                  v.status === "completed"
                    ? "bg-success/10 text-success"
                    : v.status === "current"
                    ? "bg-primary/10 text-primary"
                    : "bg-muted/10 text-muted-foreground";

                return (
                  <SidebarMenuItem key={v.id}>
                    <SidebarMenuButton
                      onClick={() => onSelect(v.id)}
                      isActive={isActive}
                      className="justify-between px-3"
                      title={statusLabel}
                    >
                      <div className="truncate text-sm">
                        <div className="font-medium">{v.version}</div>
                        <div className="text-xs text-muted-foreground">
                          {v.progress}% — {v.tasks} tasks
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="w-12">
                          <Progress
                            value={v.progress}
                            className="h-2 rounded-md"
                          />
                        </div>
                        <span
                          className={`rounded px-2 py-0.5 text-xs ${statusColor}`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })
            )}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
};

const Dashboard: React.FC = () => {
  const [overview, setOverview] = useState<DashboardOverviewDto | null>(null);
  const [recentProjects, setRecentProjects] = useState<RecentProjectDto[]>([]);
  const [taskDistribution, setTaskDistribution] = useState<
    TaskDistributionDto[]
  >([]);
  const [versions, setVersions] = useState<VersionStatDto[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [versionsLoading, setVersionsLoading] = useState(false);

  // safely get project id from project context
  const projectCtx = useProject();
  const projectId: string | undefined =
    projectCtx?.selectedProjectId ?? undefined;

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setLoading(true);
      try {
        const [ov, recent, dist] = await Promise.all([
          dashboardApi.getOverview(),
          dashboardApi.getRecentProjects(6),
          dashboardApi.getTaskDistribution(),
        ]);
        if (!mounted) return;
        setOverview(ov);
        setRecentProjects(recent);
        setTaskDistribution(dist);
      } catch (err) {
        console.error("Failed to load dashboard data", err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  // load versions on project change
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
        setVersions(rows);
        setSelectedVersionId((prev) => prev ?? rows?.[0]?.id ?? null);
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

  const stats = [
    {
      title: "Active Projects",
      value: overview ? String(overview.total_projects) : "—",
      icon: FolderOpen,
      trend: "+2 this week",
      color: "text-primary",
    },
    {
      title: "Team Members",
      value: "—",
      icon: Users,
      trend: "+5 this month",
      color: "text-info",
    },
    {
      title: "Completed Tasks",
      value: overview ? String(overview.completed_tasks) : "—",
      icon: CheckCircle,
      trend: "+12 today",
      color: "text-success",
    },
    {
      title: "Pending Issues",
      value: overview ? String(overview.pending_tasks) : "—",
      icon: AlertCircle,
      trend: "-3 this week",
      color: "text-warning",
    },
  ];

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

  return (
    <SidebarProvider>
      <div className="flex min-h-screen">
        {/* Sidebar (fixed by Sidebar primitive) */}
        <VersionsSidebar
          versions={versions}
          selectedVersionId={selectedVersionId}
          onSelect={(id) => setSelectedVersionId(id)}
          loading={versionsLoading}
        />

        {/* Main content — offset on md+ to avoid overlapping the fixed sidebar
            The value 16rem matches the SIDEBAR_WIDTH constant in your sidebar component. */}
        <div className="flex-1 p-6 space-y-6 fade-in max-w-7xl mx-auto md:ml-[16rem]">
          {/* Header */}
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                Dashboard
              </h1>
              <p className="text-muted-foreground">
                Welcome back! Here's what's happening with your projects.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="hero" size="lg" disabled={loading}>
                <Download className="h-4 w-4 mr-2" />
                Generate Report
              </Button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <Card
                key={index}
                className="card-gradient border-border/50 hover:border-primary/50 transition-colors"
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-foreground">
                    {stat.value}
                  </div>
                  <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                    <TrendingUp className="h-3 w-3" />
                    <span>{stat.trend}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Main grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left column */}
            <div className="lg:col-span-2 space-y-6">
              {/* Recent Projects */}
              <Card className="card-gradient border-border/50">
                <CardHeader>
                  <CardTitle className="text-foreground">
                    Recent Projects
                  </CardTitle>
                  <CardDescription>
                    Latest project updates and progress
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {loading ? (
                    <div className="text-sm text-muted-foreground">
                      Loading…
                    </div>
                  ) : recentProjects.length === 0 ? (
                    <div className="text-sm text-muted-foreground">
                      No recent projects
                    </div>
                  ) : (
                    recentProjects.map((project) => (
                      <div key={project.id} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <h4 className="font-medium text-foreground">
                            {project.name}
                          </h4>
                          <div className="flex items-center space-x-2">
                            <Badge
                              variant={
                                project.latest_status === "completed" ||
                                project.latest_status ===
                                  "completed".toLowerCase()
                                  ? "default"
                                  : "secondary"
                              }
                            >
                              {project.latest_status || "unknown"}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {project.team_size} members
                            </span>
                          </div>
                        </div>

                        <Progress
                          value={project.latest_progress}
                          className="h-2"
                        />
                        <div className="text-sm text-muted-foreground">
                          {project.latest_progress}% complete • Updated{" "}
                          {new Date(project.updated_at).toLocaleString()}
                        </div>
                        {project.description ? (
                          <div className="text-sm text-muted-foreground line-clamp-2">
                            {project.description}
                          </div>
                        ) : null}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Task Distribution */}
              <Card className="card-gradient border-border/50">
                <CardHeader>
                  <CardTitle className="text-foreground">
                    Task Distribution
                  </CardTitle>
                  <CardDescription>Breakdown by category</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {loading ? (
                    <div className="text-sm text-muted-foreground">
                      Loading…
                    </div>
                  ) : taskDistribution.length === 0 ? (
                    <div className="text-sm text-muted-foreground">
                      No tasks found
                    </div>
                  ) : (
                    taskDistribution.map((item, idx) => {
                      const colorClass =
                        idx === 0
                          ? "bg-primary"
                          : idx === 1
                          ? "bg-info"
                          : idx === 2
                          ? "bg-warning"
                          : "bg-success";
                      const total = taskDistribution.reduce(
                        (s, t) => s + t.count,
                        0
                      );
                      const pct =
                        total === 0
                          ? 0
                          : Math.round((item.count / total) * 100);
                      return (
                        <div
                          key={item.category}
                          className="flex items-center justify-between"
                        >
                          <div className="flex items-center space-x-3">
                            <div
                              className={`w-3 h-3 rounded-full ${colorClass}`}
                            />
                            <span className="font-medium text-foreground">
                              {item.category}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-muted-foreground">
                              {item.count} tasks
                            </span>
                            <div className="w-24 bg-muted rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${colorClass}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right column */}
            <div className="space-y-6">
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
                      className="h-40 !aspect-auto"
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
                      className="h-40 !aspect-auto"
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

              {/* fallback analytics */}
              <Card className="card-gradient border-border/50">
                <CardHeader>
                  <CardTitle className="text-foreground">
                    Project Analytics
                  </CardTitle>
                  <CardDescription>Key performance indicators</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        On-time Delivery
                      </span>
                      <span className="text-sm font-medium text-success">
                        92%
                      </span>
                    </div>
                    <Progress value={92} className="h-1" />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Resource Allocation
                      </span>
                      <span className="text-sm font-medium text-primary">
                        78%
                      </span>
                    </div>
                    <Progress value={78} className="h-1" />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Team Productivity
                      </span>
                      <span className="text-sm font-medium text-info">85%</span>
                    </div>
                    <Progress value={85} className="h-1" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Dashboard;
