import React, { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProject } from "@/hooks/useProject";
import SignIn from "./auth/SignIn";
import SignUp from "./auth/SignUp";
import Projects from "./projects/Projects";
import Dashboard from "./dashboard/Dashboard";
import MyTasks from "./tasks/MyTasks";
import SetupLayer1, { SetupLayer1OnNextData } from "./setup/SetupLayer1";
import SetupLayer2 from "./setup/SetupLayer2";
import Navbar from "@/components/Navbar";

type ViewType =
  | "signin"
  | "signup"
  | "projects"
  | "dashboard"
  | "tasks"
  | "setup1"
  | "setup2";

const Index: React.FC = () => {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { selectProject, loadProjects } = useProject();
  const [currentView, setCurrentView] = useState<ViewType>("signin");
  const [createdProjectId, setCreatedProjectId] = useState<string | undefined>(
    undefined
  );
  const [createdVersionId, setCreatedVersionId] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    if (!isAuthenticated) return;

    setCurrentView(isAdmin ? "projects" : "tasks");
    localStorage.setItem("app_view", isAdmin ? "projects" : "tasks");

    if (isAdmin) {
      const companyId = user?.company_id;
      loadProjects(companyId);
    }
  }, [isAuthenticated, isAdmin, user, loadProjects]);

  // Reload projects when returning to Projects view
  useEffect(() => {
    if (isAuthenticated && isAdmin && currentView === "projects") {
      const companyId = user?.company_id;
      loadProjects(companyId);
    }
  }, [currentView, isAuthenticated, isAdmin, user, loadProjects]);

  useEffect(() => {
    if (isAuthenticated) {
      localStorage.setItem("app_view", currentView);
    }
  }, [currentView, isAuthenticated]);

  useEffect(() => {
    if (currentView === "setup2" && createdProjectId) {
      selectProject(createdProjectId);
    }
  }, [currentView, createdProjectId, selectProject]);

  const handleAuthSuccess = () => {
    const target: ViewType = isAdmin ? "projects" : "tasks";
    setCurrentView(target);
    if (isAdmin) {
      const companyId = user?.company_id;
      loadProjects(companyId);
    }
    localStorage.setItem("app_view", target);
  };

  const handleProjectSelect = (projectId: string) => {
    selectProject(projectId);
    setCurrentView("dashboard");
    localStorage.setItem("app_view", "dashboard");
  };

  if (!isAuthenticated) {
    return currentView === "signup" ? (
      <SignUp
        onSwitchToSignIn={() => setCurrentView("signin")}
        onSuccess={handleAuthSuccess}
      />
    ) : (
      <SignIn
        onSwitchToSignUp={() => setCurrentView("signup")}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  const showNavbar =
    currentView === "dashboard" ||
    currentView === "projects" ||
    currentView === "tasks";

  switch (currentView) {
    case "projects":
      return (
        <>
          {showNavbar && (
            <Navbar currentView={currentView} setCurrentView={setCurrentView} />
          )}
          <Projects
            onSelectProject={(id) => handleProjectSelect(id)}
            onCreateProject={() => {
              setCurrentView("setup1");
              localStorage.setItem("app_view", "setup1");
            }}
            onEditVersion={(projectId: string, versionId: string) => {
              setCreatedProjectId(projectId);
              setCreatedVersionId(versionId);
              setCurrentView("setup2");
              localStorage.setItem("app_view", "setup2");
            }}
          />
        </>
      );
    case "dashboard":
      return (
        <>
          {showNavbar && (
            <Navbar currentView={currentView} setCurrentView={setCurrentView} />
          )}
          <Dashboard />
        </>
      );
    case "tasks":
      return (
        <>
          {showNavbar && (
            <Navbar currentView={currentView} setCurrentView={setCurrentView} />
          )}
          <MyTasks />
        </>
      );
    case "setup1":
      return (
        <>
          {showNavbar && (
            <Navbar currentView={currentView} setCurrentView={setCurrentView} />
          )}
          <SetupLayer1
            onNext={(data?: SetupLayer1OnNextData) => {
              setCreatedProjectId(data?.projectId);
              setCreatedVersionId(data?.versions?.[0]?.id);
              setCurrentView("setup2");
              localStorage.setItem("app_view", "setup2");
            }}
            onCancel={() => {
              setCurrentView("projects");
              localStorage.setItem("app_view", "projects");
            }}
          />
        </>
      );
    case "setup2":
      return (
        <>
          {showNavbar && (
            <Navbar currentView={currentView} setCurrentView={setCurrentView} />
          )}
          <SetupLayer2
            projectId={createdProjectId}
            versionId={createdVersionId}
            onBack={() => {
              setCurrentView("projects");
              localStorage.setItem("app_view", "projects");
              setCreatedProjectId(undefined);
              setCreatedVersionId(undefined);
            }}
            onComplete={(data) => {
              if (data?.projectId) selectProject(data.projectId);
              if (data?.versionId) {
                localStorage.setItem(
                  "dashboard_selected_version",
                  data.versionId
                );
              }

              setCurrentView("dashboard");
              localStorage.setItem("app_view", "dashboard");
            }}
          />
        </>
      );
    default:
      return isAdmin ? (
        <>
          {showNavbar && (
            <Navbar currentView={currentView} setCurrentView={setCurrentView} />
          )}
          <Projects
            onSelectProject={(id) => handleProjectSelect(id)}
            onCreateProject={() => {
              setCurrentView("setup1");
              localStorage.setItem("app_view", "setup1");
            }}
            onEditVersion={(projectId: string, versionId: string) => {
              setCreatedProjectId(projectId);
              setCreatedVersionId(versionId);
              setCurrentView("setup2");
              localStorage.setItem("app_view", "setup2");
            }}
          />
        </>
      ) : (
        <>
          {showNavbar && (
            <Navbar currentView={currentView} setCurrentView={setCurrentView} />
          )}
          <MyTasks />
        </>
      );
  }
};

export default Index;
