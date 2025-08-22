import React, { useEffect, useRef, useState } from "react";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Clock,
  Users,
  Target,
  Code,
  Bug,
  Palette,
  FileText,
  ChevronDown,
  Edit,
  X,
} from "lucide-react";
import MultiSelect from "@/components/ui/multi-select";
import { employeeApi } from "@/apis/employeeApi";
import { useAuth } from "@/hooks/useAuth";
import { taskApi } from "@/apis/taskApi";
import { versionApi } from "@/apis/versionApi";
import { subtaskApi } from "@/apis/subtasksApi";
import type {
  VersionResponseDto,
  TaskResponseDto,
  CreateTaskDto,
  UpdateTaskDto,
  ApiError,
  UpdateSubtaskDto,
} from "@/shared/types/dto";

type SimpleUser = { id: string; name: string; email?: string; role?: string };
type Subtask = {
  id: string;
  title: string;
  timeEstimate: string;
  assignees?: string[];
};
type TaskItem = {
  id: string;
  title: string;
  estimatedTime: string;
  subtasks: Subtask[];
  due_date?: string | null;
  description?: string | null;
};
type Category = {
  id: string;
  name: string;
  icon;
  color: string;
  tasks: TaskItem[];
};

interface SetupLayer2Props {
  projectId?: string;
  versionId?: string;
  onBack: () => void;
  onComplete: (data?: { projectId?: string; versionId?: string }) => void;
}

const SetupLayer2: React.FC<SetupLayer2Props> = ({
  projectId,
  versionId,
  onBack,
  onComplete,
}) => {
  const { user } = useAuth();

  // versions
  const [versions, setVersions] = useState<VersionResponseDto[]>([]);
  const [currentVersionId, setCurrentVersionId] = useState<string | undefined>(
    versionId
  );

  const [isLoading, setIsLoading] = useState(false);
  const [employees, setEmployees] = useState<SimpleUser[]>([]);
  const [employeeForm, setEmployeeForm] = useState({ name: "", email: "" });

  // UI state
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null
  );

  // AlertDialog state for info and confirm dialogs
  const [alertDialog, setAlertDialog] = useState<{
    open: boolean;
    message: string;
  }>({ open: false, message: "" });
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    message: string;
    onConfirm: (() => void) | null;
  }>({ open: false, message: "", onConfirm: null });
  const editingCategoryNameRef = useRef<string>("");
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [expandedCategories, setExpandedCategories] = useState<
    Record<string, boolean>
  >({});
  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>(
    {}
  );
  const [showNewTaskInputForCategory, setShowNewTaskInputForCategory] =
    useState<Record<string, boolean>>({});
  const [isVersionHover, setIsVersionHover] = useState(false);

  // new-task form: only title, due_date, description (no subtasks at creation)
  const [newTaskForm, setNewTaskForm] = useState<
    Record<string, { title: string; due_date: string; description: string }>
  >({});

  const [newSubtaskTitles, setNewSubtaskTitles] = useState<
    Record<string, string>
  >({});
  const [newSubtaskTimes, setNewSubtaskTimes] = useState<
    Record<string, string>
  >({});

  // per-task editing state
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskDrafts, setEditingTaskDrafts] = useState<
    Record<
      string,
      {
        title: string;
        description?: string;
        due_date?: string;
      }
    >
  >({});

  // default categories
  const [taskCategories, setTaskCategories] = useState<Category[]>(() => [
    {
      id: "development",
      name: "Development",
      icon: Code,
      color: "bg-primary",
      tasks: [],
    },
    {
      id: "bugs",
      name: "Bug Fixes",
      icon: Bug,
      color: "bg-destructive",
      tasks: [],
    },
    {
      id: "ui",
      name: "UI Enhancements",
      icon: Palette,
      color: "bg-info",
      tasks: [],
    },
    {
      id: "docs",
      name: "Documentation",
      icon: FileText,
      color: "bg-success",
      tasks: [],
    },
  ]);

  const hasUnsavedTasks = taskCategories.some((cat) =>
    cat.tasks.some((t) => t.id.startsWith("task_"))
  );

  // derived metrics
  const totalTasks = taskCategories.reduce((sum, c) => sum + c.tasks.length, 0);
  const assignedTasks = taskCategories.reduce(
    (sum, c) =>
      sum +
      c.tasks.filter((t) =>
        t.subtasks.some((s) => (s.assignees?.length ?? 0) > 0)
      ).length,
    0
  );
  const setupProgress =
    totalTasks === 0 ? 0 : (assignedTasks / totalTasks) * 100;
  const totalEstimatedTime = taskCategories.reduce(
    (sum, c) =>
      sum + c.tasks.reduce((s, t) => s + Number(t.estimatedTime || "0"), 0),
    0
  );

  // helpers
  const makeId = (prefix = "id") =>
    `${prefix}_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 6)}`;
  const parseHours = (s?: string | number) => {
    if (s == null) return 0;
    const str = String(s).trim();
    if (!str) return 0;
    return Number(str.replace(/h$/i, "")) || 0;
  };
  const chunk = <T,>(arr: T[], size: number) => {
    const out: T[][] = [];
    for (let i = 0; i < arr.length; i += size) {
      out.push(arr.slice(i, i + size));
    }
    return out;
  };
  const computeEstimatedFromSubtasks = (task: TaskItem) => {
    if (!task.subtasks || task.subtasks.length === 0) {
      return 0;
    }
    return task.subtasks.reduce(
      (s, sub) => s + parseHours(sub.timeEstimate),
      0
    );
  };

  // load employees
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const companyId = user?.company_id;
        const emps = await employeeApi.getAll(companyId);
        if (!mounted) return;
        setEmployees(
          emps.map((e) => ({ id: e.id, name: e.name ?? "", email: e.email }))
        );
      } catch (err) {
        console.error("Failed to load employees:", err);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [user?.company_id]);

  // load versions
  useEffect(() => {
    if (!projectId) return;
    let mounted = true;
    (async () => {
      setIsLoading(true);
      try {
        const vs = await versionApi.getByProject(projectId);
        if (!mounted) return;
        setVersions(vs ?? []);
        if (versionId) {
          setCurrentVersionId(versionId);
        } else if ((vs?.length ?? 0) > 0) {
          setCurrentVersionId(vs[0].id);
        } else {
          setCurrentVersionId(undefined);
        }
      } catch (err) {
        console.error("Failed to load versions:", err);
      } finally {
        setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // load tasks for version
  useEffect(() => {
    if (!currentVersionId) {
      setTaskCategories((prev) => prev.map((c) => ({ ...c, tasks: [] })));
      return;
    }

    let mounted = true;
    (async () => {
      setIsLoading(true);
      try {
        const tasks: TaskResponseDto[] = await taskApi.getByVersion(
          currentVersionId
        );
        if (!mounted) return;

        // build map keyed by category *name* (not id)
        const categoriesMap: Record<string, Category> = taskCategories.reduce(
          (acc, c) => {
            acc[c.name] = { ...c, tasks: [] };
            return acc;
          },
          {} as Record<string, Category>
        );

        for (const t of tasks) {
          const catName = (t.category as string) || "Uncategorized";

          if (!categoriesMap[catName]) {
            categoriesMap[catName] = {
              id: makeId("cat"),
              name: catName,
              icon: Code,
              color: "bg-primary",
              tasks: [],
            };
          }

          const mappedTask: TaskItem = {
            id: t.id,
            title: t.title ?? "Untitled",
            estimatedTime: String(parseHours(t.estimated_time ?? "0")),
            due_date: t.due_date ?? null,
            description: t.description ?? null,
            subtasks: (t.subtasks ?? []).map((s) => ({
              id: s.id ?? makeId("sub"),
              title: s.title ?? "Untitled subtask",
              timeEstimate: String(parseHours(s.time_estimate ?? "0")),
              assignees: (s.assignments ?? []).map((a) => a.employee_id) ?? [],
            })),
          };

          mappedTask.estimatedTime = String(
            computeEstimatedFromSubtasks(mappedTask) ||
              parseHours(mappedTask.estimatedTime)
          );

          categoriesMap[catName].tasks.push(mappedTask);
        }

        const finalCategories: Category[] = [];
        for (const def of taskCategories) {
          finalCategories.push(categoriesMap[def.name] ?? def);
          delete categoriesMap[def.name];
        }
        for (const k of Object.keys(categoriesMap)) {
          finalCategories.push(categoriesMap[k]);
        }

        setTaskCategories(finalCategories);
      } catch (err) {
        console.error("Failed to load tasks for version:", err);
      } finally {
        setIsLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentVersionId]);

  // ---- helpers for category editing ----
  const startEditingCategory = (catId: string, currentName: string) => {
    editingCategoryNameRef.current = currentName;
    setEditingCategoryId(catId);
    setTimeout(() => {
      const el = inputRefs.current[catId];
      el?.focus();
      el?.select();
    }, 0);
  };
  const saveCategoryName = (categoryId: string | null) => {
    if (!categoryId) {
      setEditingCategoryId(null);
      editingCategoryNameRef.current = "";
      return;
    }

    const name =
      (editingCategoryNameRef.current ?? "").trim() || "New category";

    setTaskCategories((prev) => {
      const updated = prev.map((c) =>
        c.id === categoryId ? { ...c, name } : c
      );

      (async () => {
        const category = updated.find((c) => c.id === categoryId);
        if (!category) return;

        const serverTasks = category.tasks.filter(
          (t) => !t.id.startsWith("task_")
        );
        if (serverTasks.length === 0) return;

        const payloads: UpdateTaskDto[] = serverTasks.map((t) => ({
          id: t.id,
          category: category.name,
        }));

        const CHUNK_SIZE = 50;
        setIsLoading(true);
        try {
          for (let i = 0; i < payloads.length; i += CHUNK_SIZE) {
            const chunkPayload = payloads.slice(i, i + CHUNK_SIZE);

            let res: TaskResponseDto[] = [];
            try {
              res = await taskApi.updateMany(chunkPayload);
            } catch (err) {
              console.error(
                "Failed to updateMany chunk for category rename:",
                err
              );
              continue;
            }

            if (Array.isArray(res) && res.length > 0) {
              setTaskCategories((current) =>
                current.map((c) => {
                  if (c.id !== categoryId) return c;
                  return {
                    ...c,
                    tasks: c.tasks.map((localTask) => {
                      const updatedFromServer = res.find(
                        (r) => r.id === localTask.id
                      );
                      if (!updatedFromServer) return localTask;
                      return {
                        ...localTask,
                        estimatedTime: String(
                          parseHours(
                            updatedFromServer.estimated_time ??
                              localTask.estimatedTime
                          )
                        ),
                        due_date:
                          updatedFromServer.due_date ?? localTask.due_date,
                        description:
                          updatedFromServer.description ??
                          localTask.description,
                      };
                    }),
                  };
                })
              );
            }
          }
        } finally {
          setIsLoading(false);
        }
      })();

      return updated;
    });

    setEditingCategoryId(null);
    editingCategoryNameRef.current = "";
  };

  useEffect(() => {
    if (!editingCategoryId) return;
    const onDoc = (e: MouseEvent) => {
      const inp = inputRefs.current[editingCategoryId];
      if (!inp) {
        saveCategoryName(editingCategoryId);
        return;
      }
      if (inp.contains(e.target as Node)) return;
      saveCategoryName(editingCategoryId);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingCategoryId]);

  const createNewCategory = () => {
    const newCat: Category = {
      id: makeId("cat"),
      name: "New category",
      icon: Code,
      color: "bg-primary",
      tasks: [],
    };
    setTaskCategories((prev) => [newCat, ...prev]);
    startEditingCategory(newCat.id, newCat.name);
    setExpandedCategories((s) => ({ ...s, [newCat.id]: true }));
  };

  // Initialize new task form (title, due_date, description) — no subtasks
  const initNewTaskForm = (categoryId: string) => {
    setNewTaskForm((prev) => ({
      ...prev,
      [categoryId]: { title: "", due_date: "", description: "" },
    }));
  };

  // Create local task in category (requires title + due_date). estimatedTime computed (0 at creation)
  const createTaskInCategory = async (categoryId: string) => {
    const form = newTaskForm[categoryId];
    if (!form) return;

    if (!form.title.trim()) {
      setAlertDialog({ open: true, message: "Title is required" });
      return;
    }
    if (!form.due_date) {
      setAlertDialog({ open: true, message: "Due date is required" });
      return;
    }

    setIsLoading(true);
    try {
      // no subtasks at creation => estimatedTime 0
      const newTask: TaskItem = {
        id: makeId("task"),
        title: form.title.trim(),
        estimatedTime: String(0),
        subtasks: [],
        due_date: form.due_date || null,
        description: form.description?.trim() || null,
      };

      setTaskCategories((prev) =>
        prev.map((c) =>
          c.id === categoryId ? { ...c, tasks: [newTask, ...c.tasks] } : c
        )
      );

      // clear form
      setShowNewTaskInputForCategory((s) => ({ ...s, [categoryId]: false }));
      setNewTaskForm((p) => {
        const copy = { ...p };
        delete copy[categoryId];
        return copy;
      });
    } catch (err) {
      console.error("Create task (local) failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Add subtask inline (local-only unless subtask already server-side)
  const addSubtaskInline = async (taskId: string) => {
    const title = (newSubtaskTitles[taskId] || "").trim();
    if (!title) return;
    const time = (newSubtaskTimes[taskId] || "1").trim() || "1";
    setIsLoading(true);
    try {
      const newSub: Subtask = {
        id: makeId("sub"),
        title,
        timeEstimate: time,
        assignees: [],
      };
      setTaskCategories((prev) =>
        prev.map((c) => ({
          ...c,
          tasks: c.tasks.map((t) =>
            t.id === taskId ? { ...t, subtasks: [...t.subtasks, newSub] } : t
          ),
        }))
      );
      setNewSubtaskTitles((s) => ({ ...s, [taskId]: "" }));
      setNewSubtaskTimes((s) => ({ ...s, [taskId]: "" }));
      setTimeout(() => setTaskEstimatedFromSubtasks(taskId), 0);
    } catch (err) {
      console.error("Add subtask failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Update subtask time locally and persist if server-side
  const updateSubtaskTime = async (
    taskId: string,
    subtaskId: string,
    newTime: string
  ) => {
    setTaskCategories((prev) =>
      prev.map((c) => ({
        ...c,
        tasks: c.tasks.map((t) =>
          t.id !== taskId
            ? t
            : {
                ...t,
                subtasks: t.subtasks.map((s) =>
                  s.id !== subtaskId ? s : { ...s, timeEstimate: newTime }
                ),
              }
        ),
      }))
    );
    setTaskEstimatedFromSubtasks(taskId);

    if (!subtaskId.startsWith("sub_")) {
      try {
        const payload: UpdateSubtaskDto = {
          time_estimate: `${parseHours(newTime)}h`,
        };
        await subtaskApi.update(subtaskId, payload);
      } catch (err) {
        console.error("Failed to update subtask on server:", err);
      }
    }
  };

  // Subtask editing state
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null);
  const [editingSubtaskDrafts, setEditingSubtaskDrafts] = useState<
    Record<string, { title: string; timeEstimate: string }>
  >({});

  const startEditingSubtask = (subtask: Subtask) => {
    setEditingSubtaskId(subtask.id);
    setEditingSubtaskDrafts((prev) => ({
      ...prev,
      [subtask.id]: {
        title: subtask.title,
        timeEstimate: subtask.timeEstimate,
      },
    }));
  };

  const cancelEditingSubtask = (subtaskId: string) => {
    setEditingSubtaskId(null);
    setEditingSubtaskDrafts((prev) => {
      const copy = { ...prev };
      delete copy[subtaskId];
      return copy;
    });
  };

  const saveEditingSubtask = async (taskId: string, subtaskId: string) => {
    const draft = editingSubtaskDrafts[subtaskId];
    if (!draft) return;
    // Update local state
    setTaskCategories((prev) =>
      prev.map((c) => ({
        ...c,
        tasks: c.tasks.map((t) =>
          t.id !== taskId
            ? t
            : {
                ...t,
                subtasks: t.subtasks.map((s) =>
                  s.id !== subtaskId
                    ? s
                    : {
                        ...s,
                        title: draft.title,
                        timeEstimate: draft.timeEstimate,
                      }
                ),
              }
        ),
      }))
    );
    setTaskEstimatedFromSubtasks(taskId);
    setEditingSubtaskId(null);
    setEditingSubtaskDrafts((prev) => {
      const copy = { ...prev };
      delete copy[subtaskId];
      return copy;
    });
    // Persist to server if backend subtask
    if (!subtaskId.startsWith("sub_")) {
      try {
        await subtaskApi.update(subtaskId, {
          title: draft.title,
          time_estimate: draft.timeEstimate,
        });
      } catch (err) {
        console.error("Failed to update subtask:", err);
      }
    }
  };

  const setTaskEstimatedFromSubtasks = (taskId: string) => {
    setTaskCategories((prev) =>
      prev.map((c) => ({
        ...c,
        tasks: c.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const sum = computeEstimatedFromSubtasks(t);
          return { ...t, estimatedTime: String(sum) };
        }),
      }))
    );
  };

  const toggleCategoryExpanded = (catId: string) =>
    setExpandedCategories((s) => ({ ...s, [catId]: !s[catId] }));
  const toggleTaskExpanded = (taskId: string) =>
    setExpandedTasks((s) => ({ ...s, [taskId]: !s[taskId] }));

  // per-task editing handlers
  const startEditingTask = (task: TaskItem) => {
    setEditingTaskId(task.id);
    setEditingTaskDrafts((p) => ({
      ...p,
      [task.id]: {
        title: task.title,
        description: task.description ?? "",
        due_date: task.due_date ?? "",
      },
    }));
  };

  const cancelEditingTask = (taskId: string) => {
    setEditingTaskId((prev) => (prev === taskId ? null : prev));
    setEditingTaskDrafts((p) => {
      const copy = { ...p };
      delete copy[taskId];
      return copy;
    });
  };

  // Save edited task: update local + compute estimated from subtasks; if server task -> update server
  const saveEditingTask = async (categoryId: string, taskId: string) => {
    const draft = editingTaskDrafts[taskId];
    if (!draft) return;

    // update local (title, description, due_date)
    setTaskCategories((prev) =>
      prev.map((c) =>
        c.id !== categoryId
          ? c
          : {
              ...c,
              tasks: c.tasks.map((t) =>
                t.id !== taskId
                  ? t
                  : {
                      ...t,
                      title: draft.title,
                      description: draft.description ?? null,
                      due_date: draft.due_date ?? null,
                    }
              ),
            }
      )
    );

    // compute estimate from current subtasks
    const currentTask =
      taskCategories
        .find((c) => c.id === categoryId)
        ?.tasks.find((t) => t.id === taskId) ?? null;

    const updatedTask = currentTask
      ? {
          ...currentTask,
          title: draft.title,
          description: draft.description ?? null,
          due_date: draft.due_date ?? null,
        }
      : null;

    const computedEstimate = updatedTask
      ? computeEstimatedFromSubtasks(updatedTask)
      : 0;

    // update UI with computed estimate
    setTaskCategories((prev) =>
      prev.map((c) =>
        c.id !== categoryId
          ? c
          : {
              ...c,
              tasks: c.tasks.map((t) =>
                t.id !== taskId
                  ? t
                  : { ...t, estimatedTime: String(computedEstimate) }
              ),
            }
      )
    );

    // clear editing state
    cancelEditingTask(taskId);

    // persist to server if this was a server-backed task id
    if (!taskId.startsWith("task_")) {
      try {
        // Find the category name for this task
        const categoryObj = taskCategories.find((c) => c.id === categoryId);
        const updatePayload: UpdateTaskDto = {
          id: taskId,
          title: draft.title,
          estimated_time: `${computedEstimate}h`,
          due_date: draft.due_date || undefined,
          description: draft.description || undefined,
          category: categoryObj ? categoryObj.name : undefined,
        };
        await taskApi.update(taskId, updatePayload);
      } catch (err) {
        console.error("Failed to persist task update:", err);
      }
    }
  };

  // assign/unassign users for a subtask (local-first); persist if server-side
  const setAssigneesForSubtask = async (
    taskId: string,
    subtaskId: string,
    newIds: string[]
  ) => {
    setTaskCategories((prev) =>
      prev.map((c) => ({
        ...c,
        tasks: c.tasks.map((t) =>
          t.id !== taskId
            ? t
            : {
                ...t,
                subtasks: t.subtasks.map((s) =>
                  s.id !== subtaskId ? s : { ...s, assignees: newIds }
                ),
              }
        ),
      }))
    );

    if (!subtaskId.startsWith("sub_")) {
      try {
        const payload: UpdateSubtaskDto = {
          assignments: (newIds || []).map((id) => ({ employee_id: id })),
        };
        await subtaskApi.update(subtaskId, payload);
      } catch (err) {
        console.error("Failed to update subtask assignments:", err);
      }
    }
  };

  const removeCategory = async (categoryId: string) => {
    setConfirmDialog({
      open: true,
      message: "Remove category and all tasks/subtasks?",
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, open: false }));
        setIsLoading(true);
        try {
          const category = taskCategories.find((c) => c.id === categoryId);
          if (!category) {
            setIsLoading(false);
            return;
          }
          const CHUNK_SIZE = 5;
          for (let i = 0; i < category.tasks.length; i += CHUNK_SIZE) {
            const slice = category.tasks.slice(i, i + CHUNK_SIZE);
            await Promise.all(
              slice.map(async (task) => {
                if (Array.isArray(task.subtasks) && task.subtasks.length > 0) {
                  const serverSubs = task.subtasks.filter(
                    (s) => !s.id.startsWith("sub_")
                  );
                  await Promise.all(
                    serverSubs.map(async (s) => {
                      try {
                        await subtaskApi.delete(s.id);
                      } catch (err) {
                        console.error(`Failed to delete subtask ${s.id}`, err);
                      }
                    })
                  );
                }
                if (!task.id.startsWith("task_")) {
                  try {
                    await taskApi.delete(task.id);
                  } catch (err) {
                    console.error(`Failed to delete task ${task.id}`, err);
                  }
                }
              })
            );
          }
          setTaskCategories((prev) => prev.filter((c) => c.id !== categoryId));
        } catch (err) {
          console.error("Failed removing category", err);
          setAlertDialog({
            open: true,
            message:
              "Failed to fully remove category. See console for details.",
          });
        } finally {
          setIsLoading(false);
        }
      },
    });
  };

  const removeTask = async (categoryId: string, taskId: string) => {
    if (!confirm("Remove this task and its subtasks?")) return;

    setIsLoading(true);
    try {
      const task = taskCategories
        .find((c) => c.id === categoryId)
        ?.tasks.find((t) => t.id === taskId);

      if (task && Array.isArray(task.subtasks)) {
        for (const sub of task.subtasks) {
          if (!sub.id.startsWith("sub_")) {
            try {
              await subtaskApi.delete(sub.id);
            } catch (e) {
              console.error(`Failed to delete subtask ${sub.id}`, e);
            }
          }
        }
      }

      if (!taskId.startsWith("task_")) {
        try {
          await taskApi.delete(taskId);
        } catch (e) {
          console.error(`Failed to delete task ${taskId}`, e);
        }
      }

      setTaskCategories((prev) =>
        prev.map((c) =>
          c.id === categoryId
            ? { ...c, tasks: c.tasks.filter((t) => t.id !== taskId) }
            : c
        )
      );

      setExpandedTasks((s) => {
        const copy = { ...s };
        delete copy[taskId];
        return copy;
      });
    } finally {
      setIsLoading(false);
    }
  };

  const removeSubtask = async (taskId: string, subtaskId: string) => {
    if (!confirm("Remove this subtask?")) return;

    setIsLoading(true);
    try {
      if (!subtaskId.startsWith("sub_")) {
        await subtaskApi.delete(subtaskId);
      }

      setTaskCategories((prev) =>
        prev.map((c) => ({
          ...c,
          tasks: c.tasks.map((t) =>
            t.id === taskId
              ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
              : t
          ),
        }))
      );

      setTimeout(() => setTaskEstimatedFromSubtasks(taskId), 0);
    } catch (err) {
      console.error("Failed to delete subtask on server:", err);
      setAlertDialog({
        open: true,
        message: "Failed to delete subtask. See console for details.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getEmployeeName = (id?: string) =>
    employees.find((e) => e.id === id)?.name ?? "Unknown";

  const createEmployee = async () => {
    if (!employeeForm.name || !employeeForm.email) return;
    const companyId = user?.company_id;
    if (!companyId) {
      setAlertDialog({ open: true, message: "Missing company_id — re-login" });
      return;
    }
    try {
      const created = await employeeApi.create({
        name: employeeForm.name,
        email: employeeForm.email,
        company_id: companyId,
      });
      setEmployees((prev) => [
        {
          id: created.id,
          name: created.name ?? "",
          email: created.email ?? "",
        },
        ...prev,
      ]);
      setEmployeeForm({ name: "", email: "" });
    } catch (err) {
      console.error(err);
      setAlertDialog({ open: true, message: "Failed to create employee" });
    }
  };

  // Build create payload only for locally-created tasks (id starts with task_)
  const prepareTasksForVersion = () => {
    const tasksPayload: CreateTaskDto[] = [];
    const flatMapIndex: { categoryId: string; taskLocalId: string }[] = [];

    for (const category of taskCategories) {
      for (const task of category.tasks) {
        if (!task.id.startsWith("task_")) continue;

        const taskEstimated = `${parseHours(task.estimatedTime)}h`;
        const taskPayload: CreateTaskDto = {
          title: task.title,
          category: category.name,
          estimated_time: taskEstimated,
          due_date: task.due_date ?? undefined,
          description: task.description ?? undefined,
          subtasks: task.subtasks.map((s) => ({
            title: s.title,
            time_estimate: `${parseHours(s.timeEstimate)}h`,
            assignments: (s.assignees ?? []).map((empId) => ({
              employee_id: empId,
            })),
            completed: false,
          })),
        };
        flatMapIndex.push({ categoryId: category.id, taskLocalId: task.id });
        tasksPayload.push(taskPayload);
      }
    }

    return { tasksPayload, flatMapIndex };
  };

  const sendTasksToVersion = async () => {
    const versionToUse = currentVersionId;
    if (!versionToUse) {
      setAlertDialog({
        open: true,
        message:
          "No version selected — please create or select a version first.",
      });
      return;
    }

    const { tasksPayload, flatMapIndex } = prepareTasksForVersion();

    if (tasksPayload.length === 0) {
      return;
    }

    setIsLoading(true);
    try {
      const createdTasks = await taskApi.createMany(versionToUse, tasksPayload);

      if (Array.isArray(createdTasks) && createdTasks.length > 0) {
        setTaskCategories((prevCats) => {
          const cats = prevCats.map((c) => ({
            ...c,
            tasks: c.tasks.map((t) => ({ ...t })),
          }));

          for (let i = 0; i < createdTasks.length; i++) {
            const created = createdTasks[i];
            const mapping = flatMapIndex[i];
            if (!mapping) continue;
            const cat = cats.find((c) => c.id === mapping.categoryId);
            if (!cat) continue;
            const taskIdx = cat.tasks.findIndex(
              (t) => t.id === mapping.taskLocalId
            );
            if (taskIdx === -1) continue;

            const numericEstimate = String(parseHours(created.estimated_time));
            cat.tasks[taskIdx] = {
              ...cat.tasks[taskIdx],
              id: created.id ?? cat.tasks[taskIdx].id,
              estimatedTime: numericEstimate,
              due_date: created.due_date ?? cat.tasks[taskIdx].due_date,
              description:
                created.description ?? cat.tasks[taskIdx].description,
            };

            if (
              Array.isArray(created.subtasks) &&
              created.subtasks.length > 0
            ) {
              const localSubs = cat.tasks[taskIdx].subtasks ?? [];
              for (let si = 0; si < created.subtasks.length; si++) {
                const createdSub = created.subtasks[si];
                if (!localSubs[si]) continue;
                localSubs[si] = {
                  ...localSubs[si],
                  id: createdSub.id ?? localSubs[si].id,
                  timeEstimate: String(parseHours(createdSub.time_estimate)),
                };
              }
              cat.tasks[taskIdx].subtasks = localSubs;
            }
          }

          return cats;
        });
      }

      console.log("Created tasks response:", createdTasks);
    } catch (err) {
      console.error("Failed to create tasks for version:", err);
      const msg =
        err?.response?.data?.message ||
        (err as ApiError)?.message ||
        "Request failed";
      setAlertDialog({ open: true, message: `Failed to create tasks: ${msg}` });
    } finally {
      setIsLoading(false);
    }
  };

  // new version creation
  const [newVersionLabel, setNewVersionLabel] = useState("");
  const createNewVersion = async () => {
    if (!projectId) {
      setAlertDialog({
        open: true,
        message: "Project ID required to create version.",
      });
      return;
    }
    if (!newVersionLabel.trim()) {
      setAlertDialog({ open: true, message: "Enter a version label." });
      return;
    }
    setIsLoading(true);
    try {
      const created = await versionApi.create(projectId, {
        version: newVersionLabel.trim(),
        status: "planning",
        progress: 0,
        tasks: [],
      });
      const vs = await versionApi.getByProject(projectId);
      setVersions(vs ?? []);
      setCurrentVersionId(created.id);
      setNewVersionLabel("");
    } catch (err) {
      console.error("Failed to create version:", err);
      setAlertDialog({
        open: true,
        message: "Failed to create version (see console)",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // employee pagination
  const [employeePage, setEmployeePage] = useState(0);
  const EMPLOYEES_PER_PAGE = 5;
  const pageCount = Math.max(
    1,
    Math.ceil(employees.length / EMPLOYEES_PER_PAGE)
  );
  const pageEmployees = employees.slice(
    employeePage * EMPLOYEES_PER_PAGE,
    (employeePage + 1) * EMPLOYEES_PER_PAGE
  );

  return (
    <div className="min-h-screen p-6 fade-in">
      {/* AlertDialog for info */}
      <AlertDialog
        open={alertDialog.open}
        onOpenChange={(open) => setAlertDialog({ ...alertDialog, open })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Notice</AlertDialogTitle>
            <AlertDialogDescription>
              {alertDialog.message}
            </AlertDialogDescription>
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

      {/* AlertDialog for confirm */}
      <AlertDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDialog.message}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() =>
                setConfirmDialog({ ...confirmDialog, open: false })
              }
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmDialog.onConfirm) confirmDialog.onConfirm();
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Task Configuration
            </h1>
            <p className="text-muted-foreground">
              Configure tasks and assignments for your project version
            </p>
          </div>

          {/* Version selector */}
          <div
            style={{ position: "relative" }}
            onMouseEnter={() => setIsVersionHover(true)}
            onMouseLeave={() => setIsVersionHover(false)}
          >
            <Select
              value={currentVersionId ?? ""}
              onValueChange={(v) => {
                if (!hasUnsavedTasks) setCurrentVersionId(v || undefined);
              }}
              disabled={hasUnsavedTasks}
            >
              <SelectTrigger
                className={`w-40 bg-muted border-border ${
                  hasUnsavedTasks ? "opacity-60 cursor-not-allowed" : ""
                }`}
              >
                <SelectValue placeholder="Select version" />
              </SelectTrigger>
              <SelectContent>
                {versions.length === 0 ? (
                  <SelectItem value="__no_versions" disabled>
                    {projectId ? "No versions" : "No project selected"}
                  </SelectItem>
                ) : (
                  versions.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.version}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {hasUnsavedTasks && isVersionHover && (
              <div
                className="absolute mt-2 text-xs bg-muted px-2 py-1 rounded shadow text-foreground border border-border z-10"
                style={{ left: 0, top: "100%" }}
              >
                New task detected. Complete setup to change version.
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left: categories */}
          <div className="lg:col-span-3 space-y-6">
            {taskCategories.map((category) => {
              const isExpanded = !!expandedCategories[category.id];
              return (
                <Card
                  key={category.id}
                  className="card-gradient border-border/50"
                >
                  <CardHeader>
                    <div className="relative w-full">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div
                            className={`w-8 h-8 rounded-full ${category.color} flex items-center justify-center`}
                          >
                            <category.icon className="h-4 w-4 text-white" />
                          </div>

                          <div>
                            {editingCategoryId === category.id ? (
                              <Input
                                ref={(el) =>
                                  (inputRefs.current[category.id] = el)
                                }
                                defaultValue={category.name}
                                onChange={(e) =>
                                  (editingCategoryNameRef.current =
                                    e.target.value)
                                }
                                onBlur={() => saveCategoryName(category.id)}
                                className="text-xl font-semibold w-56"
                                placeholder="New category"
                              />
                            ) : (
                              <div className="flex flex-col">
                                <div className="text-xl font-semibold text-foreground">
                                  {category.name}
                                </div>
                                <CardDescription>
                                  {category.tasks.length} tasks
                                </CardDescription>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 absolute right-3 top-3">
                          <Badge variant="secondary">
                            {category.tasks.reduce(
                              (sum, task) =>
                                sum + parseHours(task.estimatedTime),
                              0
                            )}
                            h total
                          </Badge>

                          <Button
                            size="sm"
                            className="bg-muted/10 hover:bg-muted/20"
                            onClick={() =>
                              startEditingCategory(category.id, category.name)
                            }
                            aria-label="Edit category"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>

                          <Button
                            size="sm"
                            className="text-muted-foreground bg-muted/10 hover:bg-muted/20"
                            onClick={() => removeCategory(category.id)}
                            aria-label="Remove category"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div
                      className="cursor-pointer"
                      onClick={() => toggleCategoryExpanded(category.id)}
                      role="button"
                      aria-expanded={isExpanded}
                    >
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                        <span>{isExpanded ? "Collapse" : "Expand"}</span>
                      </div>
                    </div>

                    {isExpanded ? (
                      <>
                        {category.tasks.map((task) => {
                          const isTaskExpanded = !!expandedTasks[task.id];
                          return (
                            <div key={task.id} className="space-y-2">
                              <Card className="bg-muted/30 border-border/30 hover:border-primary/50 transition-colors">
                                <CardHeader className="pb-3 p-3">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleTaskExpanded(task.id);
                                        }}
                                        aria-expanded={isTaskExpanded}
                                        aria-label={
                                          isTaskExpanded
                                            ? "Collapse task"
                                            : "Expand task"
                                        }
                                        className="flex items-center"
                                      >
                                        <ChevronDown
                                          className={`h-4 w-4 text-muted-foreground transition-transform ${
                                            isTaskExpanded ? "rotate-180" : ""
                                          }`}
                                        />
                                      </button>

                                      <div>
                                        {editingTaskId === task.id ? (
                                          <div className="space-y-2">
                                            <Input
                                              value={
                                                editingTaskDrafts[task.id]
                                                  ?.title ?? ""
                                              }
                                              onChange={(e) =>
                                                setEditingTaskDrafts((p) => ({
                                                  ...p,
                                                  [task.id]: {
                                                    ...p[task.id],
                                                    title: e.target.value,
                                                  },
                                                }))
                                              }
                                              className="text-lg font-medium"
                                            />
                                            <div className="flex items-center gap-2 mt-1">
                                              <div className="text-xs text-muted-foreground">
                                                Estimated:
                                                <span className="ml-1 font-medium">
                                                  {task.estimatedTime}h
                                                </span>
                                              </div>

                                              <input
                                                type="date"
                                                value={
                                                  editingTaskDrafts[task.id]
                                                    ?.due_date ?? ""
                                                }
                                                onChange={(e) =>
                                                  setEditingTaskDrafts((p) => ({
                                                    ...p,
                                                    [task.id]: {
                                                      ...p[task.id],
                                                      due_date: e.target.value,
                                                    },
                                                  }))
                                                }
                                                className="text-xs bg-transparent border rounded px-2 py-1"
                                              />
                                            </div>
                                          </div>
                                        ) : (
                                          <div>
                                            <div className="text-lg font-medium">
                                              {task.title}
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
                                              <Clock className="h-3 w-3" />{" "}
                                              <span>{task.estimatedTime}h</span>
                                              {task.due_date ? (
                                                <>
                                                  <span>•</span>
                                                  <span>
                                                    Due{" "}
                                                    {new Date(
                                                      task.due_date
                                                    ).toLocaleDateString()}
                                                  </span>
                                                </>
                                              ) : null}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      {editingTaskId === task.id ? (
                                        <>
                                          <Button
                                            size="sm"
                                            onClick={() =>
                                              saveEditingTask(
                                                category.id,
                                                task.id
                                              )
                                            }
                                          >
                                            Save
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="dark"
                                            onClick={() =>
                                              cancelEditingTask(task.id)
                                            }
                                          >
                                            Cancel
                                          </Button>
                                        </>
                                      ) : (
                                        <>
                                          <Button
                                            size="sm"
                                            className="bg-muted/10 hover:bg-muted/20"
                                            onClick={() =>
                                              startEditingTask(task)
                                            }
                                            aria-label="Edit task"
                                          >
                                            <Edit className="h-4 w-4" />
                                          </Button>
                                          <Button
                                            size="sm"
                                            className="text-muted-foreground bg-muted/10 hover:bg-muted/20"
                                            onClick={() =>
                                              setConfirmDialog({
                                                open: true,
                                                message:
                                                  "Remove this task and its subtasks?",
                                                onConfirm: () =>
                                                  removeTask(
                                                    category.id,
                                                    task.id
                                                  ),
                                              })
                                            }
                                            aria-label="Remove task"
                                          >
                                            <X className="h-4 w-4" />
                                          </Button>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </CardHeader>

                                {isTaskExpanded ? (
                                  <CardContent>
                                    <div className="space-y-2">
                                      <h5 className="text-sm font-medium text-muted-foreground">
                                        Subtasks:
                                      </h5>

                                      {task.subtasks.map((subtask) => (
                                        <div
                                          key={subtask.id}
                                          className="flex items-center justify-between p-2 bg-muted/20 rounded-md"
                                        >
                                          <div>
                                            <div className="flex items-center gap-3">
                                              <div className="text-sm font-medium">
                                                {editingSubtaskId ===
                                                subtask.id ? (
                                                  <Input
                                                    value={
                                                      editingSubtaskDrafts[
                                                        subtask.id
                                                      ]?.title ?? ""
                                                    }
                                                    onChange={(e) =>
                                                      setEditingSubtaskDrafts(
                                                        (prev) => ({
                                                          ...prev,
                                                          [subtask.id]: {
                                                            ...prev[subtask.id],
                                                            title:
                                                              e.target.value,
                                                          },
                                                        })
                                                      )
                                                    }
                                                    className="w-32"
                                                  />
                                                ) : (
                                                  <span>{subtask.title}</span>
                                                )}
                                              </div>
                                              <Input
                                                value={subtask.timeEstimate}
                                                onChange={(e) =>
                                                  updateSubtaskTime(
                                                    task.id,
                                                    subtask.id,
                                                    e.target.value.replace(
                                                      /[^\d]/g,
                                                      ""
                                                    )
                                                  )
                                                }
                                                onBlur={() =>
                                                  setTaskEstimatedFromSubtasks(
                                                    task.id
                                                  )
                                                }
                                                className="w-20 text-xs"
                                              />
                                              <div className="text-xs text-muted-foreground">
                                                h
                                              </div>
                                            </div>
                                            <div className="mt-2 flex items-center gap-2 flex-wrap">
                                              {chunk(
                                                subtask.assignees ?? [],
                                                5
                                              ).map((row, idx) => (
                                                <div
                                                  key={idx}
                                                  className="flex gap-1 mt-1"
                                                >
                                                  {row.map((empId) => {
                                                    const emp = employees.find(
                                                      (e) => e.id === empId
                                                    );
                                                    return (
                                                      <div
                                                        key={empId}
                                                        className="text-xs px-2 py-1 bg-muted/60 rounded text-foreground"
                                                        title={emp?.email ?? ""}
                                                      >
                                                        {emp?.name ??
                                                          empId.slice(0, 8)}
                                                      </div>
                                                    );
                                                  })}
                                                </div>
                                              ))}
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-2">
                                            <MultiSelect
                                              value={subtask.assignees ?? []}
                                              onChange={(ids) =>
                                                setAssigneesForSubtask(
                                                  task.id,
                                                  subtask.id,
                                                  ids
                                                )
                                              }
                                              options={employees}
                                              placeholder="Assign user"
                                            />

                                            {editingSubtaskId === subtask.id ? (
                                              <>
                                                <Button
                                                  size="sm"
                                                  onClick={() =>
                                                    saveEditingSubtask(
                                                      task.id,
                                                      subtask.id
                                                    )
                                                  }
                                                >
                                                  Save
                                                </Button>
                                                <Button
                                                  size="sm"
                                                  variant="dark"
                                                  onClick={() =>
                                                    cancelEditingSubtask(
                                                      subtask.id
                                                    )
                                                  }
                                                >
                                                  Cancel
                                                </Button>
                                              </>
                                            ) : (
                                              <>
                                                <Button
                                                  size="sm"
                                                  className="bg-muted/10 hover:bg-muted/20"
                                                  onClick={() =>
                                                    startEditingSubtask(subtask)
                                                  }
                                                  aria-label="Edit subtask"
                                                >
                                                  <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                  size="sm"
                                                  className="text-muted-foreground bg-muted/10 hover:bg-muted/20"
                                                  onClick={() =>
                                                    setConfirmDialog({
                                                      open: true,
                                                      message:
                                                        "Remove this subtask?",
                                                      onConfirm: () =>
                                                        removeSubtask(
                                                          task.id,
                                                          subtask.id
                                                        ),
                                                    })
                                                  }
                                                  aria-label="Remove subtask"
                                                >
                                                  <X className="h-4 w-4" />
                                                </Button>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      ))}

                                      {/* quick add subtask */}
                                      <div className="flex items-center justify-between pt-2 border-t border-border/50">
                                        <div className="flex items-center gap-2">
                                          <Input
                                            placeholder="Add subtask..."
                                            value={
                                              newSubtaskTitles[task.id] ?? ""
                                            }
                                            onChange={(e) =>
                                              setNewSubtaskTitles((s) => ({
                                                ...s,
                                                [task.id]: e.target.value,
                                              }))
                                            }
                                            onKeyDown={(e) => {
                                              if (e.key === "Enter")
                                                addSubtaskInline(task.id);
                                            }}
                                            className="w-64"
                                          />
                                          <Input
                                            placeholder="hrs"
                                            value={
                                              newSubtaskTimes[task.id] ?? ""
                                            }
                                            onChange={(e) =>
                                              setNewSubtaskTimes((s) => ({
                                                ...s,
                                                [task.id]:
                                                  e.target.value.replace(
                                                    /[^\d]/g,
                                                    ""
                                                  ),
                                              }))
                                            }
                                            className="w-20"
                                          />
                                          <Button
                                            size="sm"
                                            onClick={() =>
                                              addSubtaskInline(task.id)
                                            }
                                          >
                                            Save
                                          </Button>
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                          Enter to add
                                        </div>
                                      </div>

                                      {/* Description */}
                                      <div className="mt-3">
                                        <label className="text-sm text-muted-foreground">
                                          Description
                                        </label>
                                        {editingTaskId === task.id ? (
                                          <textarea
                                            value={
                                              editingTaskDrafts[task.id]
                                                ?.description ?? ""
                                            }
                                            onChange={(e) =>
                                              setEditingTaskDrafts((p) => ({
                                                ...p,
                                                [task.id]: {
                                                  ...p[task.id],
                                                  description: e.target.value,
                                                },
                                              }))
                                            }
                                            className="w-full mt-1 p-2 bg-muted/10 rounded"
                                            rows={3}
                                            placeholder="Optional: describe the task, goals or acceptance criteria"
                                          />
                                        ) : (
                                          <div className="text-sm text-muted-foreground mt-1 line-clamp-3">
                                            {task.description ??
                                              "No description"}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </CardContent>
                                ) : null}
                              </Card>
                            </div>
                          );
                        })}

                        {/* add task UI (NO subtasks at creation) */}
                        <div className="flex justify-center mt-2">
                          {showNewTaskInputForCategory[category.id] ? (
                            <div className="w-full max-w-2xl p-4 bg-muted/10 rounded flex flex-col gap-3">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <label className="text-xs font-medium">
                                    Title
                                  </label>
                                  <Input
                                    placeholder="Task title"
                                    value={
                                      newTaskForm[category.id]?.title ?? ""
                                    }
                                    onChange={(e) =>
                                      setNewTaskForm((prev) => ({
                                        ...prev,
                                        [category.id]: {
                                          ...(prev[category.id] ?? {
                                            title: "",
                                            due_date: "",
                                            description: "",
                                          }),
                                          title: e.target.value,
                                        },
                                      }))
                                    }
                                  />
                                </div>

                                <div className="space-y-1">
                                  <label className="text-xs font-medium">
                                    Due date
                                  </label>
                                  <br />
                                  <input
                                    type="date"
                                    value={
                                      newTaskForm[category.id]?.due_date ?? ""
                                    }
                                    onChange={(e) =>
                                      setNewTaskForm((prev) => ({
                                        ...prev,
                                        [category.id]: {
                                          ...(prev[category.id] ?? {
                                            title: "",
                                            due_date: "",
                                            description: "",
                                          }),
                                          due_date: e.target.value,
                                        },
                                      }))
                                    }
                                    className="h-9 px-2 py-1 bg-muted/50 border border-border rounded text-sm"
                                  />
                                </div>
                              </div>

                              <div className="space-y-1">
                                <label className="text-xs font-medium">
                                  Description (optional)
                                </label>
                                <textarea
                                  placeholder="Optional: describe the task, goals or acceptance criteria"
                                  value={
                                    newTaskForm[category.id]?.description ?? ""
                                  }
                                  onChange={(e) =>
                                    setNewTaskForm((prev) => ({
                                      ...prev,
                                      [category.id]: {
                                        ...(prev[category.id] ?? {
                                          title: "",
                                          due_date: "",
                                          description: "",
                                        }),
                                        description: e.target.value,
                                      },
                                    }))
                                  }
                                  className="w-full mt-1 p-2 bg-muted/10 rounded text-sm"
                                  rows={3}
                                />
                              </div>

                              <div className="flex gap-2 justify-end">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setShowNewTaskInputForCategory((s) => ({
                                      ...s,
                                      [category.id]: false,
                                    }));
                                    setNewTaskForm((p) => {
                                      const copy = { ...p };
                                      delete copy[category.id];
                                      return copy;
                                    });
                                  }}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    createTaskInCategory(category.id)
                                  }
                                >
                                  Save Task
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => {
                                setShowNewTaskInputForCategory((s) => ({
                                  ...s,
                                  [category.id]: true,
                                }));
                                initNewTaskForm(category.id); // init here (handler), not in render
                              }}
                            >
                              Add Task
                            </Button>
                          )}
                        </div>
                      </>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}

            {/* Create new version control */}
            <Card className="card-gradient border-border/50">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center space-x-2">
                  <Plus className="h-5 w-5 text-primary" />{" "}
                  <span>Create New Version</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 items-center">
                  <Input
                    placeholder="e.g. v2.1.0"
                    value={newVersionLabel}
                    onChange={(e) => setNewVersionLabel(e.target.value)}
                  />
                  <Button onClick={createNewVersion} disabled={!projectId}>
                    Create
                  </Button>
                </div>
                {!projectId && (
                  <div className="text-xs text-muted-foreground mt-2">
                    Project ID required to create a new version. Return to the
                    project page and start version creation from there.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right side summary & employees */}
          <div className="space-y-6">
            <Card className="card-gradient border-border/50">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center space-x-2">
                  <Target className="h-5 w-5 text-primary" />{" "}
                  <span>Setup Progress</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-foreground">
                    {Math.round(setupProgress)}%
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Tasks Assigned
                  </div>
                </div>
                <Progress value={setupProgress} className="h-2" />
                <div className="text-sm text-muted-foreground">
                  {assignedTasks} of {totalTasks} tasks have assignees
                </div>
              </CardContent>
            </Card>

            <Card className="card-gradient border-border/50">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center space-x-2">
                  <Clock className="h-5 w-5 text-primary" />{" "}
                  <span>Time Distribution</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-center">
                  <div className="text-2xl font-bold text-foreground">
                    {totalEstimatedTime}h
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Total Estimated Time
                  </div>
                </div>
                {taskCategories.map((category) => {
                  const categoryTime = category.tasks.reduce(
                    (sum, task) => sum + parseHours(task.estimatedTime),
                    0
                  );
                  const percentage =
                    totalEstimatedTime === 0
                      ? 0
                      : (categoryTime / totalEstimatedTime) * 100;
                  return (
                    <div key={category.id} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-foreground">{category.name}</span>
                        <span className="text-muted-foreground">
                          {categoryTime}h
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${category.color}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <div className="space-y-3">
              <Button
                variant="glow"
                className="w-full"
                size="lg"
                onClick={async () => {
                  setIsLoading(true);
                  try {
                    await sendTasksToVersion();
                    // Set version status to active
                    if (currentVersionId) {
                      await versionApi.update(currentVersionId, {
                        status: "active",
                      });
                    }
                    await new Promise((r) => setTimeout(r, 400));
                    onComplete({
                      projectId: projectId,
                      versionId: currentVersionId,
                    });
                  } finally {
                    setIsLoading(false);
                  }
                }}
                disabled={isLoading}
              >
                {isLoading ? "Completing Setup..." : "Complete Setup"}
              </Button>
              <Button
                variant="dark"
                className="w-full"
                onClick={() => {
                  if (hasUnsavedTasks) {
                    setConfirmDialog({
                      open: true,
                      message:
                        "You have unsaved new tasks. Are you sure you want to cancel setup? Unsaved tasks will be lost.",
                      onConfirm: () => onBack(),
                    });
                  } else {
                    onBack();
                  }
                }}
              >
                Cancel Task Configuration
              </Button>
            </div>

            <Card className="card-gradient border-border/50">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center space-x-2">
                  <Users className="h-5 w-5 text-primary" />{" "}
                  <span>Available Users</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Name"
                      value={employeeForm.name}
                      onChange={(e) =>
                        setEmployeeForm((p) => ({ ...p, name: e.target.value }))
                      }
                    />
                    <Input
                      placeholder="Email"
                      value={employeeForm.email}
                      onChange={(e) =>
                        setEmployeeForm((p) => ({
                          ...p,
                          email: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button onClick={createEmployee} size="sm">
                      Create Employee
                    </Button>
                  </div>
                </div>

                {/* paginated employees */}
                {pageEmployees.map((userObj) => (
                  <div
                    key={userObj.id}
                    className="flex items-center justify-between p-2 bg-muted/30 rounded-md"
                  >
                    <div>
                      <div className="text-sm font-medium text-foreground">
                        {userObj.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {userObj.email ?? "—"}
                      </div>
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between mt-2">
                  <div className="text-xs text-muted-foreground">
                    Showing {employeePage * EMPLOYEES_PER_PAGE + 1}-
                    {Math.min(
                      (employeePage + 1) * EMPLOYEES_PER_PAGE,
                      employees.length
                    )}{" "}
                    of {employees.length}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEmployeePage((p) => Math.max(0, p - 1))}
                      disabled={employeePage === 0}
                    >
                      Prev
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setEmployeePage((p) => Math.min(pageCount - 1, p + 1))
                      }
                      disabled={employeePage >= pageCount - 1}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <Button
          variant="hero"
          size="lg"
          className="fixed bottom-6 right-6 rounded-full shadow-xl"
          onClick={createNewCategory}
        >
          <Plus className="h-5 w-5 mr-2" /> New Category
        </Button>
      </div>
    </div>
  );
};

export default SetupLayer2;
