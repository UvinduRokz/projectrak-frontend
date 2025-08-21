import React from "react";
import { useAuth } from "@/hooks/useAuth";
import { LogOut } from "lucide-react";

type Props = {
  currentView: string;
  setCurrentView: React.Dispatch<React.SetStateAction<string>>;
};

const Navbar: React.FC<Props> = ({ currentView, setCurrentView }) => {
  const { isAdmin, logout } = useAuth();

  const onLogoClick = () => {
    const target = isAdmin ? "projects" : "tasks";
    setCurrentView(target);
    localStorage.setItem("app_view", target);
  };

  const handleLogout = async () => {
    await logout();
    localStorage.removeItem("app_view");
    setCurrentView("signin");
  };

  return (
    <div className="w-full bg-primary/90 border-b border-border p-4 flex items-center justify-between shadow-sm backdrop-blur">
      <button
        onClick={onLogoClick}
        className="flex items-center gap-3 brand-link"
        aria-label="Go to home"
      >
        <img src="/favicon.ico" alt="logo" className="h-9 w-9" />
        <span className="text-xl font-bold brand-underline">projecTraK</span>
      </button>

      <div className="flex items-center gap-2">
        <button
          className="logout-link inline-flex items-center gap-2 px-2 py-1"
          onClick={handleLogout}
          aria-label="Logout"
        >
          <span className="logout-content inline-flex items-center gap-2">
            <LogOut className="logout-icon h-5 w-5" />
            <span className="logout-underline logout-text text-lg font-semibold">
              Logout
            </span>
          </span>
        </button>
      </div>
    </div>
  );
};

export default Navbar;
