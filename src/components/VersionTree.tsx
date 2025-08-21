import React, { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { VersionStatDto } from "@/shared/types/dto";

interface VersionTreeProps {
  versions: VersionStatDto[];
  selectedVersionId?: string | null;
  onSelect: (versionId: string) => void;
  loading?: boolean;
}

function parseVersionRaw(raw?: string) {
  if (!raw) return { valid: false };
  const clean = raw.replace(/^v/i, "").trim();
  const parts = clean.split(".");
  const major = parseInt(parts[0] ?? "", 10);
  const minor = parseInt(parts[1] ?? "", 10);
  const patch = parseInt(parts[2] ?? "", 10);
  const valid =
    !Number.isNaN(major) && !Number.isNaN(minor) && !Number.isNaN(patch);
  return { valid, major, minor, patch, clean } as const;
}

const getStatusColor = (status?: string) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
    case "current":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400";
  }
};

const SELECTED_ROW_CLASS =
  "bg-gradient-to-r from-primary/6 to-primary/2 border-l-4 border-l-primary shadow-sm text-primary font-semibold";

const VersionTree: React.FC<VersionTreeProps> = ({
  versions,
  selectedVersionId,
  onSelect,
  loading,
}) => {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const majors = useMemo(() => {
    const m = new Map<number, Map<number, VersionStatDto[]>>();

    versions.forEach((v) => {
      const parsed = parseVersionRaw(v.version);
      if (!parsed.valid) return;
      const { major, minor } = parsed;

      if (!m.has(major)) m.set(major, new Map());
      const minorMap = m.get(major)!;
      if (!minorMap.has(minor)) minorMap.set(minor, []);
      minorMap.get(minor)!.push(v);
    });

    m.forEach((minorMap) => {
      minorMap.forEach((arr) => {
        arr.sort((a, b) => {
          const pa = parseVersionRaw(a.version);
          const pb = parseVersionRaw(b.version);
          const aPatch = pa.patch ?? 0;
          const bPatch = pb.patch ?? 0;
          return bPatch - aPatch;
        });
      });
    });

    return m;
  }, [versions]);

  const rootMajors = useMemo(() => {
    const result: number[] = [];
    Array.from(majors.keys())
      .sort((a, b) => b - a)
      .forEach((major) => {
        const minorMap = majors.get(major)!;
        const zeroMinor = minorMap.get(0);
        const hasRoot = !!zeroMinor?.some((v) => {
          const p = parseVersionRaw(v.version);
          return p.valid && p.minor === 0 && p.patch === 0;
        });
        if (hasRoot) result.push(major);
      });
    return result;
  }, [majors]);

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-4 w-20 bg-muted rounded" />
              <div className="h-3 w-32 bg-muted rounded" />
            </CardHeader>
            <CardContent>
              <div className="h-2 w-full bg-muted rounded mb-2" />
              <div className="h-3 w-24 bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (rootMajors.length === 0) {
    return (
      <div className="p-8 text-center">
        <div className="text-muted-foreground text-sm">
          No versions available
        </div>
      </div>
    );
  }

  const toggle = (key: string) => {
    const next = new Set(expanded);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setExpanded(next);
  };

  return (
    <div className="space-y-3 p-1">
      {rootMajors.map((major) => {
        const minorMap = majors.get(major)!;
        // find the root version object (vX.0.0)
        const rootMinorArr = minorMap.get(0) || [];
        const rootVersion = rootMinorArr.find((v) => {
          const p = parseVersionRaw(v.version);
          return p.valid && p.minor === 0 && p.patch === 0;
        });

        // collect minor keys sorted desc
        const minorKeys = Array.from(minorMap.keys()).sort((a, b) => b - a);
        const hasMinorChildren = minorKeys.some((k) => k !== 0);
        const majKey = `maj:${major}`;
        const isMajExpanded = expanded.has(majKey);

        const isSelectedMajor = selectedVersionId === rootVersion?.id;

        return (
          <Card key={major} className="overflow-hidden">
            <CardHeader
              role="button"
              tabIndex={0}
              aria-current={isSelectedMajor ? "true" : undefined}
              className={`p-4 cursor-pointer hover:bg-muted/50 transition-colors ${
                isSelectedMajor ? SELECTED_ROW_CLASS : ""
              }`}
              onClick={(e) => {
                e.stopPropagation();
                if (rootVersion) onSelect(rootVersion.id);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (rootVersion) onSelect(rootVersion.id);
                }
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {hasMinorChildren ? (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        toggle(majKey);
                      }}
                      className="pt-1"
                      aria-hidden
                    >
                      {isMajExpanded ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  ) : (
                    <div style={{ width: 16 }} />
                  )}

                  <div>
                    <CardTitle className="text-base">v{major}.0.0</CardTitle>
                    <CardDescription className="text-sm">
                      {rootVersion
                        ? `Root: ${rootVersion.version}`
                        : "Root version not found"}
                    </CardDescription>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge className={getStatusColor(rootVersion?.status)}>
                    {rootVersion?.status ?? "unknown"}
                  </Badge>
                </div>
              </div>

              {/* show small progress if root has it */}
              {rootVersion && (
                <div className="mt-3">
                  <Progress value={rootVersion.progress} className="h-2" />
                  <div className="flex justify-between text-sm text-muted-foreground mt-1">
                    <span>{rootVersion.progress}% complete</span>
                    <span>{rootVersion.tasks} tasks</span>
                  </div>
                </div>
              )}
            </CardHeader>

            {/* Minor list (indent) - rendered only when major expanded */}
            {hasMinorChildren && isMajExpanded && (
              <CardContent className="p-0">
                <div className="divide-y">
                  {minorKeys.map((minor) => {
                    const versionsArr = minorMap.get(minor) || [];
                    // versionsArr sorted descending by patch
                    const latest = versionsArr[0];
                    const hasPatches = versionsArr.some((v) => {
                      const p = parseVersionRaw(v.version);
                      return p.valid && p.patch > 0;
                    });
                    const minKey = `min:${major}.${minor}`;
                    const isMinExpanded = expanded.has(minKey);

                    const isSelectedMinor = selectedVersionId === latest?.id;

                    return (
                      <div key={minKey} className="pl-4">
                        <div
                          role="button"
                          tabIndex={0}
                          aria-current={isSelectedMinor ? "true" : undefined}
                          className={`flex items-start justify-between p-3 cursor-pointer hover:bg-muted/30 transition-colors ${
                            isSelectedMinor ? SELECTED_ROW_CLASS : ""
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            // select the latest under this minor
                            if (latest) onSelect(latest.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              if (latest) onSelect(latest.id);
                            }
                          }}
                        >
                          <div className="flex items-center gap-3">
                            {hasPatches ? (
                              <div
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggle(minKey);
                                }}
                                className="pt-1"
                                aria-hidden
                              >
                                {isMinExpanded ? (
                                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                            ) : (
                              <div style={{ width: 16 }} />
                            )}

                            <div>
                              <div className="font-medium text-sm">
                                v{major}.{minor}.x
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Latest: {latest?.version ?? "—"}
                                {versionsArr.length > 1 &&
                                  ` (${versionsArr.length} versions)`}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Badge className={getStatusColor(latest?.status)}>
                              {latest?.status ?? "unknown"}
                            </Badge>
                          </div>
                        </div>

                        {/* Patch list (indented more) */}
                        {hasPatches && isMinExpanded && (
                          <div className="pl-8 border-l border-muted/10">
                            {versionsArr.map((v) => {
                              const isSelectedPatch =
                                selectedVersionId === v.id;
                              return (
                                <button
                                  key={v.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelect(v.id);
                                  }}
                                  aria-current={
                                    isSelectedPatch ? "true" : undefined
                                  }
                                  className={`w-full p-2 text-left border-b border-border last:border-b-0 hover:bg-muted/20 transition-colors ${
                                    isSelectedPatch ? SELECTED_ROW_CLASS : ""
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-medium text-sm">
                                      {v.version}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <Badge
                                        className={getStatusColor(v.status)}
                                      >
                                        {v.status ?? "unknown"}
                                      </Badge>
                                    </div>
                                  </div>
                                  <div className="text-xs text-muted-foreground mt-1 flex justify-between">
                                    <span>{v.progress}% complete</span>
                                    <span>{v.tasks} tasks</span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
};

export default VersionTree;
