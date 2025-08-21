import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Settings, FileText } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { projectApi } from "@/apis/projectApi";

export type SetupLayer1OnNextData = {
  projectId?: string;
  versions?: { id?: string; version: string }[];
};

interface SetupLayer1Props {
  onNext: (data?: SetupLayer1OnNextData) => void;
  onCancel?: () => void;
}

const SetupLayer1: React.FC<SetupLayer1Props> = ({ onNext, onCancel }) => {
  const { user } = useAuth();
  const [setupType, setSetupType] = useState<"automatic" | "manual">("manual");
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    projectName: "",
    description: "",
    version: "",
    duration: "",
    projectType: "",
    prmFile: null as File | null,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleInputChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setFormData((prev) => ({ ...prev, prmFile: file }));
  }

  function buildCreateProjectPayload() {
    const companyId = user?.company_id;
    if (!companyId) {
      throw new Error("Missing company_id in authenticated user");
    }

    const payload = {
      company_id: companyId,
      name: formData.projectName,
      description: formData.description || undefined,
      versions: [],
    };

    if (formData.version && formData.version.trim() !== "") {
      payload.versions = [
        {
          version: formData.version.trim(),
          status: "planning",
          progress: 0,
          tasks: [],
        },
      ];
    }

    return payload;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (setupType === "automatic") {
      navigate("/under-construction");
      return;
    }

    const companyId = user?.company_id;
    if (!companyId) {
      setError("Could not determine your company — please login again.");
      return;
    }

    setIsLoading(true);
    try {
      const payload = buildCreateProjectPayload();
      const createdProject = await projectApi.create(payload);

      // normalize versions into { id?, version }
      let versions: { id?: string; version: string }[] | undefined = undefined;
      if (Array.isArray(createdProject?.versions)) {
        versions = createdProject.versions.map((v) => ({
          id: v?.id ?? undefined,
          version: v?.version ?? String(v),
        }));
      }

      const nextData: SetupLayer1OnNextData = {
        projectId: createdProject?.id,
        versions,
      };

      onNext(nextData);
    } catch (err) {
      console.error("Create project failed:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to create project";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen p-6 fade-in">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Project Setup</h1>
          <p className="text-muted-foreground">
            Choose how you want to set up your project
          </p>
        </div>

        {/* Setup Type Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card
            className={`card-gradient border-border/50 cursor-pointer transition-all hover:border-primary/50 ${
              setupType === "automatic" ? "border-primary bg-primary/5" : ""
            }`}
            onClick={() => setSetupType("automatic")}
          >
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mb-4">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-foreground">Automatic Setup</CardTitle>
              <CardDescription>
                AI-powered project analysis using PRM files
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                  <span>Upload PRM documents</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                  <span>AI analyzes requirements</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                  <span>Automatic task generation</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                  <span>Smart time estimates</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card
            className={`card-gradient border-border/50 cursor-pointer transition-all hover:border-primary/50 ${
              setupType === "manual" ? "border-primary bg-primary/5" : ""
            }`}
            onClick={() => setSetupType("manual")}
          >
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mb-4">
                <Settings className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-foreground">
                Manual Configuration
              </CardTitle>
              <CardDescription>
                Set up your project manually with custom settings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                  <span>Define project details</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                  <span>Manual task creation</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                  <span>Custom time estimates</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                  <span>Full control over setup</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Configuration Form */}
        <Card className="card-gradient border-border/50">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center space-x-2">
              {setupType === "automatic" ? (
                <>
                  <Sparkles className="h-5 w-5 text-primary" />
                  <span>Automatic Project Setup</span>
                </>
              ) : (
                <>
                  <Settings className="h-5 w-5 text-primary" />
                  <span>Manual Project Configuration</span>
                </>
              )}
            </CardTitle>
            <CardDescription>
              {setupType === "automatic"
                ? "Upload your PRM files and let AI configure your project"
                : "Enter your project details manually"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="projectName" className="text-foreground">
                    Project Name
                  </Label>
                  <Input
                    id="projectName"
                    name="projectName"
                    type="text"
                    placeholder="Enter project name"
                    value={formData.projectName}
                    onChange={handleInputChange}
                    className="bg-muted border-border"
                    required
                  />
                </div>

                {setupType === "manual" && (
                  <div className="space-y-2">
                    <Label htmlFor="version" className="text-foreground">
                      Version
                    </Label>
                    <Input
                      id="version"
                      name="version"
                      type="text"
                      placeholder="v1.0.0"
                      value={formData.version}
                      onChange={handleInputChange}
                      className="bg-muted border-border"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-foreground">
                  Project Description
                </Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Describe your project goals and requirements"
                  value={formData.description}
                  onChange={handleInputChange}
                  className="bg-muted border-border min-h-[100px]"
                  required
                />
              </div>

              {setupType === "automatic" && (
                <div className="space-y-2">
                  <Label htmlFor="prmFile" className="text-foreground">
                    Upload PRM File
                  </Label>
                  <div className="relative">
                    <Input
                      id="prmFile"
                      name="prmFile"
                      type="file"
                      accept=".pdf,.doc,.docx,.txt"
                      onChange={handleFileChange}
                      className="bg-muted border-border file:bg-primary file:text-primary-foreground file:border-0 file:rounded-md file:px-3 file:py-1"
                    />
                    <div className="mt-2 text-sm text-muted-foreground flex items-center space-x-2">
                      <FileText className="h-4 w-4" />
                      <span>
                        PRM upload is optional now — PRM processing will be
                        enabled later
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {error && <div className="text-sm text-destructive">{error}</div>}

              <div className="flex justify-end space-x-4">
                <Button
                  variant="dark"
                  type="button"
                  onClick={() => {
                    if (typeof onCancel === "function") {
                      onCancel();
                      return;
                    }
                    setFormData({
                      projectName: "",
                      description: "",
                      version: "",
                      duration: "",
                      projectType: "",
                      prmFile: null,
                    });
                    setError(null);
                  }}
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  variant="glow"
                  size="lg"
                  disabled={isLoading}
                >
                  {isLoading
                    ? "Processing..."
                    : "Continue to Task Configuration"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SetupLayer1;
