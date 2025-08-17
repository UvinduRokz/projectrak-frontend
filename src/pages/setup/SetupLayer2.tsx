// SetupLayer2.tsx
import React, { useEffect, useRef, useState } from "react";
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
  Wand2,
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
import { API_PATHS } from "@/shared/constants/apiPaths";
import axios from "axios";
import { taskApi } from "@/apis/taskApi";
import { versionApi } from "@/apis/versionApi";
import type { VersionResponseDto, TaskResponseDto } from "@/shared/types/dto";

type SimpleUser = { id: string; name: string; email?: string; role?: string };
type Subtask = {
  id: string;
  title: string;
  timeEstimate: string; // numeric string hours (e.g. "4")
  assignees?: string[];
};
type TaskItem = {
  id: string;
  title: string;
  estimatedTime: string; // numeric string hours
  subtasks: Subtask[];
};
type Category = {
  id: string;
  name: string;
  icon;
  color: string;
  tasks: TaskItem[];
};

interface SetupLayer2Props {
  projectId?: string; // used to fetch versions and create new version
  versionId?: string; // optional initial version to edit
  onBack: () => void;
  onComplete: () => void;
}

const SetupLayer2: React.FC<SetupLayer2Props> = ({
  projectId,
  versionId,
  onBack,
  onComplete,
}) => {
  const { user } = useAuth();

  // list of versions for the project
  const [versions, setVersions] = useState<VersionResponseDto[]>([]);
  // current selected version id (used for GET/POST)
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
  const [newTaskTitleForCategory, setNewTaskTitleForCategory] = useState<
    Record<string, string>
  >({});
  const [newSubtaskTitles, setNewSubtaskTitles] = useState<
    Record<string, string>
  >({});
  const [newSubtaskTimes, setNewSubtaskTimes] = useState<
    Record<string, string>
  >({});

  // default categories (keeps order)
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

  // derived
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
      return parseHours(task.estimatedTime);
    }
    return task.subtasks.reduce(
      (s, sub) => s + parseHours(sub.timeEstimate),
      0
    );
  };

  // load employees (for MultiSelect)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const emps = await employeeApi.getAll();
        if (!mounted) return;
        setEmployees(
          emps.map((e) => ({
            id: e.id,
            name: e.name ?? "",
            email: e.email ?? "",
          }))
        );
      } catch (err) {
        console.error("Failed to load employees:", err);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // fetch versions when projectId provided
  useEffect(() => {
    if (!projectId) return;
    let mounted = true;
    (async () => {
      setIsLoading(true);
      try {
        const vs = await versionApi.getByProject(projectId);
        if (!mounted) return;
        setVersions(vs ?? []);

        // choose initial version
        if (versionId) {
          setCurrentVersionId(versionId);
        } else if ((vs?.length ?? 0) > 0) {
          // pick latest (first) or keep undefined if none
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

  // whenever currentVersionId changes -> load tasks for that version
  useEffect(() => {
    if (!currentVersionId) {
      // clear UI if no version selected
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

        // Map tasks into categories preserving defaults first
        const categoriesMap: Record<string, Category> = taskCategories.reduce(
          (acc, c) => {
            acc[c.id] = { ...c, tasks: [] };
            return acc;
          },
          {} as Record<string, Category>
        );

        for (const t of tasks) {
          const catId = (t.category as string) || "uncategorized";
          if (!categoriesMap[catId]) {
            categoriesMap[catId] = {
              id: catId,
              name: catId.charAt(0).toUpperCase() + catId.slice(1) || catId,
              icon: Code,
              color: "bg-primary",
              tasks: [],
            };
          }

          const mappedTask: TaskItem = {
            id: t.id,
            title: t.title ?? "Untitled",
            estimatedTime: String(parseHours(t.estimated_time ?? "0")),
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

          categoriesMap[catId].tasks.push(mappedTask);
        }

        // produce array: defaults in order, then extras
        const finalCategories: Category[] = [];
        for (const def of taskCategories) {
          finalCategories.push(categoriesMap[def.id] ?? def);
          delete categoriesMap[def.id];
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

  // ---- Local-only UI handlers (no network calls until Complete Setup) ----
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
    setTaskCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, name } : c))
    );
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

  const createTaskInCategory = async (categoryId: string) => {
    const title = (newTaskTitleForCategory[categoryId] || "").trim();
    if (!title) return;
    setIsLoading(true);
    try {
      const newTask: TaskItem = {
        id: makeId("task"),
        title,
        estimatedTime: "1",
        subtasks: [],
      };
      setTaskCategories((prev) =>
        prev.map((c) =>
          c.id === categoryId ? { ...c, tasks: [newTask, ...c.tasks] } : c
        )
      );
      setNewTaskTitleForCategory((s) => ({ ...s, [categoryId]: "" }));
      setShowNewTaskInputForCategory((s) => ({ ...s, [categoryId]: false }));
    } catch (err) {
      console.error("Create task (local) failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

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

  const updateSubtaskTime = (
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

  // local-only set assignees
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
  };

  const removeCategory = async (categoryId: string) => {
    if (!confirm("Remove category and all tasks/subtasks?")) return;
    setTaskCategories((prev) => prev.filter((c) => c.id !== categoryId));
  };
  const removeTask = async (categoryId: string, taskId: string) => {
    if (!confirm("Remove this task and its subtasks?")) return;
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
  };
  const removeSubtask = async (taskId: string, subtaskId: string) => {
    if (!confirm("Remove this subtask?")) return;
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
  };

  const getEmployeeName = (id?: string) =>
    employees.find((e) => e.id === id)?.name ?? "Unknown";

  const createEmployee = async () => {
    if (!employeeForm.name || !employeeForm.email) return;
    const companyId = user?.company_id;
    if (!companyId) {
      alert("Missing company_id — re-login");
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
      alert("Failed to create employee");
    }
  };

  // Build tasks payload + flat map for later local id -> created id mapping
  const prepareTasksForVersion = () => {
    const tasksPayload = [];
    const flatMapIndex: { categoryId: string; taskLocalId: string }[] = [];

    for (const category of taskCategories) {
      for (const task of category.tasks) {
        const taskEstimated = `${parseHours(task.estimatedTime)}h`;
        const taskPayload = {
          title: task.title,
          category: category.id,
          priority: "medium",
          status: "pending",
          estimated_time: taskEstimated,
          description: "",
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
      alert("No version selected — please create or select a version first.");
      return;
    }

    const { tasksPayload, flatMapIndex } = prepareTasksForVersion();
    if (tasksPayload.length === 0) {
      alert("No tasks to send.");
      return;
    }

    setIsLoading(true);
    try {
      const base = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("access_token");
      const resp = await axios.post(
        `${base}${API_PATHS.VERSION_TASKS(versionToUse)}`,
        tasksPayload,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }
      );

      const createdTasks = resp?.data ?? [];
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
            };
          }
          return cats;
        });
      }

      console.log("Created tasks response:", createdTasks);
    } catch (err) {
      console.error("Failed to create tasks for version:", err);
      const msg =
        err?.response?.data?.message || err?.message || "Request failed";
      alert(`Failed to create tasks: ${msg}`);
    } finally {
      setIsLoading(false);
    }
  };

  // create a new version and refresh versions list (select new one)
  const [newVersionLabel, setNewVersionLabel] = useState("");
  const createNewVersion = async () => {
    if (!projectId) {
      alert("Project ID required to create version.");
      return;
    }
    if (!newVersionLabel.trim()) {
      alert("Enter a version label.");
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
      // refresh versions list
      const vs = await versionApi.getByProject(projectId);
      setVersions(vs ?? []);
      // select created version
      setCurrentVersionId(created.id);
      setNewVersionLabel("");
    } catch (err) {
      console.error("Failed to create version:", err);
      alert("Failed to create version (see console)");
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

          {/* Version selector populated from versionApi.getByProject(projectId) */}
          <div className="flex space-x-3">
            <Select
              value={currentVersionId ?? ""}
              onValueChange={(v) => setCurrentVersionId(v || undefined)}
            >
              <SelectTrigger className="w-40 bg-muted border-border">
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

            <Button variant="hero" onClick={() => {}}>
              <Wand2 className="h-4 w-4 mr-2" /> Auto-generate Tasks
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left: categories (same layout as before) */}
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
                                        <div className="text-lg font-medium">
                                          {task.title}
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
                                          <Clock className="h-3 w-3" />{" "}
                                          <span>{task.estimatedTime}h</span>
                                          <Users className="h-3 w-3 ml-2" />{" "}
                                          <span>
                                            {task.subtasks.reduce(
                                              (acc, s) =>
                                                acc +
                                                (s.assignees?.length ?? 0),
                                              0
                                            )}{" "}
                                            assigned
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <Button
                                        size="sm"
                                        className="text-muted-foreground bg-muted/10 hover:bg-muted/20"
                                        onClick={() =>
                                          removeTask(category.id, task.id)
                                        }
                                        aria-label="Remove task"
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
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
                                                {subtask.title}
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

                                            <Button
                                              size="sm"
                                              className="text-muted-foreground bg-muted/10 hover:bg-muted/20"
                                              onClick={() =>
                                                removeSubtask(
                                                  task.id,
                                                  subtask.id
                                                )
                                              }
                                              aria-label="Remove subtask"
                                            >
                                              <X className="h-4 w-4" />
                                            </Button>
                                          </div>
                                        </div>
                                      ))}

                                      {/* quick add subtask */}
                                      <div className="flex items-center justify-between p-2 bg-muted/10 rounded-md">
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
                                    </div>
                                  </CardContent>
                                ) : null}
                              </Card>
                            </div>
                          );
                        })}

                        {/* add task UI */}
                        <div className="flex justify-center mt-2">
                          {showNewTaskInputForCategory[category.id] ? (
                            <div className="flex items-center gap-2 w-full max-w-md">
                              <Input
                                placeholder="New task title"
                                value={
                                  newTaskTitleForCategory[category.id] ?? ""
                                }
                                onChange={(e) =>
                                  setNewTaskTitleForCategory((s) => ({
                                    ...s,
                                    [category.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter")
                                    createTaskInCategory(category.id);
                                }}
                                className="flex-1"
                              />
                              <Button
                                size="sm"
                                onClick={() =>
                                  createTaskInCategory(category.id)
                                }
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="dark"
                                onClick={() =>
                                  setShowNewTaskInputForCategory((s) => ({
                                    ...s,
                                    [category.id]: false,
                                  }))
                                }
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() =>
                                setShowNewTaskInputForCategory((s) => ({
                                  ...s,
                                  [category.id]: true,
                                }))
                              }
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

            <div className="space-y-3">
              <Button
                variant="glow"
                className="w-full"
                size="lg"
                onClick={async () => {
                  setIsLoading(true);
                  try {
                    await sendTasksToVersion();
                    await new Promise((r) => setTimeout(r, 400));
                    onComplete();
                  } finally {
                    setIsLoading(false);
                  }
                }}
                disabled={isLoading}
              >
                {isLoading ? "Completing Setup..." : "Complete Setup"}
              </Button>
              <Button variant="dark" className="w-full" onClick={onBack}>
                Back to Project Setup
              </Button>
            </div>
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
