import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Search,
  Filter,
  Clock,
  Calendar,
  ChevronDown,
  Play,
  Pause,
  CheckCircle,
  Circle,
  AlertTriangle,
  Target,
} from "lucide-react";
import { taskApi } from "@/apis/taskApi";
import { subtaskApi } from "@/apis/subtasksApi";
import { useAuth } from "@/hooks/useAuth";
import type {
  TaskResponseDto,
  SubtaskResponseDto,
  UpdateTaskDto,
} from "@/shared/types/dto";

const MyTasks: React.FC = () => {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [tasks, setTasks] = useState<TaskResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>(
    {}
  );

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const rows = await taskApi.getMyTasks();
        if (!mounted) return;
        setTasks(rows);
      } catch (err) {
        console.error("Failed loading my tasks", err);
        setError(
          err?.message ||
            "Failed loading tasks. Try refreshing or check the network."
        );
      } finally {
        if (mounted) setLoading(false);
      }
    };

    if (isAuthenticated) load();

    return () => {
      mounted = false;
    };
  }, [isAuthenticated, user?.id, isAdmin]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (activeFilter !== "all" && task.status !== activeFilter) return false;
      if (
        searchQuery &&
        !task.title.toLowerCase().includes(searchQuery.toLowerCase())
      )
        return false;
      return true;
    });
  }, [tasks, searchQuery, activeFilter]);

  function computeProgressFromSubtasks(subtasks?: SubtaskResponseDto[]) {
    if (!subtasks || subtasks.length === 0) return 0;
    const completed = subtasks.filter((s) => s.completed).length;
    return Math.round((completed / subtasks.length) * 100);
  }

  const toggleSubtask = async (taskId: string, subtask: SubtaskResponseDto) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id !== taskId
          ? t
          : {
              ...t,
              subtasks: t.subtasks?.map((s) =>
                s.id === subtask.id ? { ...s, completed: !s.completed } : s
              ),
              progress: computeProgressFromSubtasks(
                t.subtasks?.map((s) =>
                  s.id === subtask.id ? { ...s, completed: !s.completed } : s
                )
              ),
            }
      )
    );

    try {
      await subtaskApi.update(subtask.id, { completed: !subtask.completed });

      const parentTask = tasks.find((t) => t.id === taskId);
      if (parentTask) {
        const newProgress = computeProgressFromSubtasks(
          parentTask.subtasks?.map((s) =>
            s.id === subtask.id ? { ...s, completed: !s.completed } : s
          )
        );
        try {
          const updated = await taskApi.update(taskId, {
            progress: newProgress,
          });
          setTasks((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, ...updated } : t))
          );
        } catch {
          console.warn("Failed syncing task progress after subtask toggle.");
        }
      }
    } catch (err) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id !== taskId
            ? t
            : {
                ...t,
                subtasks: t.subtasks?.map((s) =>
                  s.id === subtask.id
                    ? { ...s, completed: subtask.completed }
                    : s
                ),
                progress: computeProgressFromSubtasks(
                  t.subtasks?.map((s) =>
                    s.id === subtask.id
                      ? { ...s, completed: subtask.completed }
                      : s
                  )
                ),
              }
        )
      );
      window.alert(
        err?.message || "Failed updating subtask. Check your connection."
      );
    }
  };

  const handleTaskAction = async (taskId: string, action: string) => {
    setActionLoading((s) => ({ ...s, [taskId]: true }));
    const task = tasks.find((t) => t.id === taskId);
    if (!task) {
      setActionLoading((s) => ({ ...s, [taskId]: false }));
      return;
    }

    try {
      let payload: Partial<UpdateTaskDto> = {};

      if (action === "start") {
        payload = {
          status: "in_progress",
          progress: task.progress > 0 ? task.progress : 1,
        };
      } else if (action === "pause") {
        payload = { status: "planning" };
      } else if (action === "cancel") {
        payload = { status: "cancelled" };
      } else if (action === "complete") {
        payload = { status: "completed", progress: 100 };
      } else {
        setActionLoading((s) => ({ ...s, [taskId]: false }));
        return;
      }

      const updated = await taskApi.update(taskId, payload);
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, ...updated } : t))
      );
    } catch (err) {
      console.error("Task action failed", err);
      window.alert(err?.message || "Action failed. Try again.");
    } finally {
      setActionLoading((s) => ({ ...s, [taskId]: false }));
    }
  };

  return (
    <div className="p-6 space-y-6 fade-in max-w-7xl mx-auto">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">My Tasks</h1>
          <p className="text-muted-foreground">
            Track and manage your assigned tasks
          </p>
        </div>
        <div className="flex space-x-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-64 bg-muted border-border"
            />
          </div>
          <Button
            variant="dark"
            size="default"
            onClick={() => {
              setLoading(true);
              taskApi
                .getMyTasks()
                .then((rows) => setTasks(rows))
                .catch((err) => {
                  console.error(err);
                  window.alert("Failed to refresh tasks.");
                })
                .finally(() => setLoading(false));
            }}
          >
            <Filter className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {error ? <div className="text-destructive text-sm">{error}</div> : null}

      {loading ? (
        <div className="space-y-4">
          <div className="h-6 w-48 bg-muted rounded" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-40 bg-muted/30 rounded" />
            <div className="h-40 bg-muted/30 rounded" />
            <div className="h-40 bg-muted/30 rounded" />
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="card-gradient border-border/50 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Tasks
            </CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {tasks.length}
            </div>
          </CardContent>
        </Card>

        <Card className="card-gradient border-border/50 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              In Progress
            </CardTitle>
            <Play className="h-4 w-4 text-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {tasks.filter((t) => t.status === "in_progress").length}
            </div>
          </CardContent>
        </Card>

        <Card className="card-gradient border-border/50 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Completed
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {tasks.filter((t) => t.status === "completed").length}
            </div>
          </CardContent>
        </Card>

        <Card className="card-gradient border-border/50 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Overdue
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {
                tasks.filter(
                  (t) =>
                    t.due_date &&
                    new Date(t.due_date) < new Date() &&
                    t.status !== "completed"
                ).length
              }
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-4">
          <button
            onClick={() => setActiveFilter("all")}
            className={`px-3 py-1 rounded ${
              activeFilter === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-muted"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setActiveFilter("pending")}
            className={`px-3 py-1 rounded ${
              activeFilter === "pending"
                ? "bg-primary text-primary-foreground"
                : "bg-muted"
            }`}
          >
            Pending
          </button>
          <button
            onClick={() => setActiveFilter("in_progress")}
            className={`px-3 py-1 rounded ${
              activeFilter === "in_progress"
                ? "bg-primary text-primary-foreground"
                : "bg-muted"
            }`}
          >
            In Progress
          </button>
          <button
            onClick={() => setActiveFilter("review")}
            className={`px-3 py-1 rounded ${
              activeFilter === "review"
                ? "bg-primary text-primary-foreground"
                : "bg-muted"
            }`}
          >
            In Review
          </button>
          <button
            onClick={() => setActiveFilter("completed")}
            className={`px-3 py-1 rounded ${
              activeFilter === "completed"
                ? "bg-primary text-primary-foreground"
                : "bg-muted"
            }`}
          >
            Completed
          </button>
        </div>

        <div className="space-y-4">
          {filteredTasks.length === 0 && !loading ? (
            <div className="text-sm text-muted-foreground">No tasks found</div>
          ) : (
            filteredTasks.map((task) => (
              <Card
                key={task.id}
                className="card-gradient border-border/50 hover:border-primary/50 transition-colors"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <CardTitle className="text-foreground">
                        {task.title}
                      </CardTitle>
                      <div className="flex items-center space-x-2">
                        <Badge
                          className={
                            task.priority === "high"
                              ? "bg-warning text-warning-foreground"
                              : task.priority === "medium"
                              ? "bg-info text-info-foreground"
                              : "bg-muted text-muted-foreground"
                          }
                        >
                          {task.priority}
                        </Badge>
                        <Badge
                          className={
                            task.status === "completed"
                              ? "bg-success text-success-foreground"
                              : task.status === "in_progress"
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          }
                        >
                          {task.status.replace("_", " ")}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {task.project_version_id
                            ? `Version: ${task.project_version_id}`
                            : ""}
                        </span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      {task.status === "in_progress" && (
                        <Button
                          variant="dark"
                          size="sm"
                          onClick={() => handleTaskAction(task.id, "pause")}
                          disabled={!!actionLoading[task.id]}
                        >
                          <Pause className="h-4 w-4" />
                        </Button>
                      )}
                      {task.status === "pending" && (
                        <Button
                          variant="glow"
                          size="sm"
                          onClick={() => handleTaskAction(task.id, "start")}
                          disabled={!!actionLoading[task.id]}
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                      )}
                      {task.status !== "completed" && (
                        <Button
                          variant="hero"
                          size="sm"
                          onClick={() => handleTaskAction(task.id, "complete")}
                          disabled={!!actionLoading[task.id]}
                        >
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTaskAction(task.id, "cancel")}
                        disabled={!!actionLoading[task.id]}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <p className="text-muted-foreground">
                    {task.description ?? ""}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        Due: {task.due_date ?? "—"}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        Remaining: {task.remaining_time ?? "—"}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-muted-foreground">
                        {Number(task.progress ?? 0)}% complete
                      </span>
                    </div>
                  </div>

                  <Progress
                    value={Number(task.progress ?? 0)}
                    className="h-2"
                  />

                  <details className="mt-3">
                    <summary className="flex items-center space-x-2 cursor-pointer text-sm text-muted-foreground">
                      <ChevronDown className="h-4 w-4" />
                      <span>
                        Subtasks (
                        {task.subtasks?.filter((st) => st.completed).length ??
                          0}
                        /{task.subtasks?.length ?? 0})
                      </span>
                    </summary>

                    <div className="mt-3 space-y-2">
                      {(task.subtasks ?? []).map((subtask) => (
                        <div
                          key={subtask.id}
                          className="flex items-center justify-between p-2 bg-muted/30 rounded-md"
                        >
                          <div className="flex items-center space-x-3">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                              onClick={() => toggleSubtask(task.id, subtask)}
                            >
                              {subtask.completed ? (
                                <CheckCircle className="h-4 w-4 text-success" />
                              ) : (
                                <Circle className="h-4 w-4 text-muted-foreground" />
                              )}
                            </Button>
                            <span
                              className={`text-sm ${
                                subtask.completed
                                  ? "line-through text-muted-foreground"
                                  : "text-foreground"
                              }`}
                            >
                              {subtask.title}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {subtask.time_estimate ?? "—"}
                          </span>
                        </div>
                      ))}
                      {(!task.subtasks || task.subtasks.length === 0) && (
                        <div className="text-sm text-muted-foreground">
                          No subtasks
                        </div>
                      )}
                    </div>
                  </details>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default MyTasks;
