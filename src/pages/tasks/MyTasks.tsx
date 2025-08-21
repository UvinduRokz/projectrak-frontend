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
import { employeeApi } from "@/apis/employeeApi";
import { useAuth } from "@/hooks/useAuth";
import type {
  TaskResponseDto,
  SubtaskResponseDto,
  UpdateTaskDto,
  AssignmentResponseDto,
  ApiError,
} from "@/shared/types/dto";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

const MyTasks: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [tasks, setTasks] = useState<TaskResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>(
    {}
  );
  const [employeesMap, setEmployeesMap] = useState<
    Record<string, { name: string; email?: string }>
  >({});
  const [sortBy, setSortBy] = useState<
    "none" | "priority" | "remaining" | "due"
  >("none");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [alertDialog, setAlertDialog] = useState<{ open: boolean; message: string }>(
    { open: false, message: "" }
  );

  const refreshTasks = async () => {
    setLoading(true);
    try {
      const rows = await taskApi.getMyTasks();
      setTasks(rows);
      setError(null);
    } catch (err) {
      console.error("Failed loading my tasks", err);
      setError(
        (err && (err as ApiError).message) ||
          "Failed loading tasks. Try refreshing or check the network."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    if (!isAuthenticated) return;
    (async () => {
      await refreshTasks();
      try {
        const emps = await employeeApi.getAll();
        if (!mounted) return;
        const map: Record<string, { name: string; email?: string }> = {};
        for (const e of emps) {
          map[e.id] = {
            name: e.name ?? e.email ?? e.id.slice(0, 8),
            email: e.email,
          };
        }
        setEmployeesMap(map);
      } catch (err) {
        console.warn(
          "Failed to load employees for MyTasks assignee names",
          err
        );
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isAuthenticated]);

  function computeProgressFromSubtasks(subtasks?: SubtaskResponseDto[]) {
    if (!subtasks || subtasks.length === 0) return 0;
    const completed = subtasks.filter((s) => s.completed).length;
    return Math.round((completed / subtasks.length) * 100);
  }

  const priorityScore = (p?: "low" | "medium" | "high") =>
    p === "high" ? 2 : p === "medium" ? 1 : 0;

  const parseRemaining = (s?: string | null) => {
    if (!s) return Number.POSITIVE_INFINITY;
    const str = String(s).trim();
    const m = str.match(/(\d+(?:\.\d+)?)/);
    if (!m) return Number.POSITIVE_INFINITY;
    const n = parseFloat(m[1]);
    if (/d/i.test(str)) return n * 24 * 60;
    if (/h/i.test(str)) return n * 60;
    if (/m/i.test(str)) return n;
    return n;
  };

  const toggleSort = (key: "priority" | "remaining" | "due") => {
    if (sortBy === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir("asc");
    }
  };

  const filteredTasks = useMemo(() => {
    let arr = tasks.filter((task) => {
      if (activeFilter !== "all" && task.status !== activeFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const inTaskTitle = task.title.toLowerCase().includes(q);
        const inSubtask = (task.subtasks ?? []).some((st) =>
          st.title.toLowerCase().includes(q)
        );
        const inProjectName = (task.project_name ?? "")
          .toLowerCase()
          .includes(q);
        if (!inTaskTitle && !inSubtask && !inProjectName) return false;
      }
      return true;
    });

    if (sortBy !== "none") {
      const dir = sortDir === "asc" ? 1 : -1;
      arr = arr.slice().sort((a, b) => {
        if (sortBy === "priority") {
          const pa = priorityScore(a.priority);
          const pb = priorityScore(b.priority);
          if (pa === pb) return 0;
          return (pa > pb ? 1 : -1) * dir * -1;
        }
        if (sortBy === "remaining") {
          const ra = parseRemaining(a.remaining_time);
          const rb = parseRemaining(b.remaining_time);
          if (ra === rb) return 0;
          return (ra > rb ? 1 : -1) * dir;
        }
        if (sortBy === "due") {
          const da = a.due_date
            ? new Date(a.due_date).getTime()
            : Number.POSITIVE_INFINITY;
          const db = b.due_date
            ? new Date(b.due_date).getTime()
            : Number.POSITIVE_INFINITY;
          if (da === db) return 0;
          return (da > db ? 1 : -1) * dir;
        }
        return 0;
      });
    }

    return arr;
  }, [tasks, searchQuery, activeFilter, sortBy, sortDir]);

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
      await refreshTasks();
    } catch (err) {
      console.error("Failed updating subtask:", err);
      await refreshTasks();
      setAlertDialog({
        open: true,
        message:
          (err && (err as ApiError).message) ||
          "Failed updating subtask. Check your connection."
      });
    }
  };

  const handleTaskAction = async (taskId: string, action: string) => {
    setActionLoading((s) => ({ ...s, [taskId]: true }));
    try {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;

      if (action === "complete") {
        const subs = task.subtasks ?? [];
        const subsToUpdate = subs.filter((s) => !s.completed);
        if (subsToUpdate.length > 0) {
          await Promise.all(
            subsToUpdate.map((s) =>
              subtaskApi.update(s.id, { completed: true }).catch((err) => {
                console.warn(`Failed to mark subtask ${s.id} completed:`, err);
              })
            )
          );
        }

        // Use the same payload structure as SetupLayer2
        const updatePayload: UpdateTaskDto = {
          id: taskId,
          title: task.title,
          estimated_time: task.estimated_time ?? undefined,
          due_date: task.due_date ?? undefined,
          description: task.description ?? undefined,
          category: task.category ?? undefined,
          status: "completed",
        };
        await taskApi.update(taskId, updatePayload);
        await refreshTasks();
      } else {
        const updatePayload: UpdateTaskDto = {
          id: taskId,
          title: task.title,
          estimated_time: task.estimated_time ?? undefined,
          due_date: task.due_date ?? undefined,
          description: task.description ?? undefined,
          category: task.category ?? undefined,
        };

        if (action === "start") {
          updatePayload.status = "in_progress";
        } else if (action === "pause") {
          updatePayload.status = "pending";
        } else if (action === "review") {
          updatePayload.status = "review";
        } else {
          return;
        }

        await taskApi.update(taskId, updatePayload);
        await refreshTasks();
      }
    } catch (err) {
      console.error("Task action failed", err);
      setAlertDialog({
        open: true,
        message:
          (err && (err as ApiError).message) || "Action failed. Try again."
      });
      await refreshTasks();
    } finally {
      setActionLoading((s) => ({ ...s, [taskId]: false }));
    }
  };

  const renderAssignees = (assignments?: AssignmentResponseDto[]) => {
    if (!assignments || assignments.length === 0) return null;
    const filtered = assignments.filter((a) => a.employee_id !== user?.id);
    if (filtered.length === 0)
      return <span className="text-xs text-muted-foreground">Only you</span>;
    return (
      <div className="flex flex-wrap gap-1">
        {filtered.map((a) => {
          const emp = employeesMap[a.employee_id];
          const label = emp ? emp.name : a.employee_id.slice(0, 8);
          return (
            <div
              key={a.employee_id}
              className="text-xs px-2 py-1 bg-muted/60 rounded text-foreground"
              title={emp?.email ?? a.employee_id}
            >
              {label}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* AlertDialog for info */}
      <AlertDialog
        open={alertDialog.open}
        onOpenChange={(open) => setAlertDialog({ ...alertDialog, open })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Notice</AlertDialogTitle>
            <AlertDialogDescription>{alertDialog.message}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => setAlertDialog({ ...alertDialog, open: false })}
            >
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="p-6 space-y-6 fade-in max-w-7xl mx-auto">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              My Tasks
            </h1>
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
              onClick={async () => {
                setLoading(true);
                try {
                  await refreshTasks();
                } catch (err) {
                  console.error(err);
                  setAlertDialog({ open: true, message: "Failed to refresh tasks." });
                } finally {
                  setLoading(false);
                }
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
                Total Incomplete Tasks
              </CardTitle>
              <Target className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {tasks.filter((t) => t.status !== "completed").length}
                <span className="ml-2 text-base font-normal text-muted-foreground">
                  | Incomplete Subtasks:{" "}
                  {tasks.reduce(
                    (sum, t) =>
                      sum +
                      (t.subtasks?.filter((st) => !st.completed).length ?? 0),
                    0
                  )}
                </span>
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

            <div className="ml-2 flex items-center space-x-2">
              <button
                onClick={() => toggleSort("priority")}
                className={`px-2 py-1 rounded text-sm ${
                  sortBy === "priority"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
                title="Sort by priority"
              >
                Priority{" "}
                {sortBy === "priority" ? (sortDir === "asc" ? "▲" : "▼") : ""}
              </button>

              <button
                onClick={() => toggleSort("remaining")}
                className={`px-2 py-1 rounded text-sm ${
                  sortBy === "remaining"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
                title="Sort by remaining time"
              >
                Remaining{" "}
                {sortBy === "remaining" ? (sortDir === "asc" ? "▲" : "▼") : ""}
              </button>

              <button
                onClick={() => toggleSort("due")}
                className={`px-2 py-1 rounded text-sm ${
                  sortBy === "due"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
                title="Sort by due date"
              >
                Due {sortBy === "due" ? (sortDir === "asc" ? "▲" : "▼") : ""}
              </button>
            </div>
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
                            {task.project_name ? (
                              <>
                                Project:{" "}
                                <span className="font-bold">
                                  {task.project_name}
                                </span>
                              </>
                            ) : (
                              ""
                            )}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {task.project_version?.version ? (
                              <>
                                Version:{" "}
                                <span className="font-bold">
                                  {task.project_version.version}
                                </span>
                              </>
                            ) : (
                              ""
                            )}
                          </span>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        {/* Show start/pause if progress < 100 */}
                        {Number(task.progress ?? 0) < 100 && (
                          <>
                            {task.status !== "in_progress" && (
                              <Button
                                variant="glow"
                                size="sm"
                                onClick={() => handleTaskAction(task.id, "start")}
                                disabled={!!actionLoading[task.id]}
                              >
                                <Play className="h-4 w-4" />
                              </Button>
                            )}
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
                          </>
                        )}

                        {/* Show review if not review, toggle back to in_progress if review */}
                        {task.status !== "completed" && (
                          <>
                            {task.status !== "review" ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleTaskAction(task.id, "review")
                                }
                                disabled={!!actionLoading[task.id]}
                              >
                                Review
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleTaskAction(task.id, "start")}
                                disabled={!!actionLoading[task.id]}
                              >
                                Back to In Progress
                              </Button>
                            )}
                          </>
                        )}

                        {/* Show complete if progress < 100 */}
                        {Number(task.progress ?? 0) < 100 && (
                          <Button
                            variant="hero"
                            size="sm"
                            onClick={() => handleTaskAction(task.id, "complete")}
                            disabled={!!actionLoading[task.id]}
                          >
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                        )}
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
                              <div>
                                <div
                                  className={`text-sm ${
                                    subtask.completed
                                      ? "line-through text-muted-foreground"
                                      : "text-foreground"
                                  }`}
                                >
                                  {subtask.title}
                                </div>
                                <div className="mt-1 text-xs">
                                  {renderAssignees(subtask.assignments)}
                                </div>
                              </div>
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
    </>
  );
};

export default MyTasks;
