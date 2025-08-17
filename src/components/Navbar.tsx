import React from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { RefreshCw, LogOut } from "lucide-react";

type Props = {
  currentView: string;
  setCurrentView: React.Dispatch<React.SetStateAction<string>>;
  onReload?: () => void;
};

const Navbar: React.FC<Props> = ({ currentView, setCurrentView, onReload }) => {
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
    <div className="w-full bg-card/50 border-b border-border p-3 flex items-center justify-between">
      <button onClick={onLogoClick} className="flex items-center gap-3">
        <img src="/favicon.ico" alt="logo" className="h-8 w-8" />
        <span className="text-lg font-semibold text-foreground">
          projecTraK
        </span>
      </button>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => (onReload ? onReload() : window.location.reload())}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>

        <Button variant="ghost" size="sm" onClick={handleLogout}>
          <LogOut className="h-4 w-4 mr-2" />
          Logout
        </Button>
      </div>
    </div>
  );
};

export default Navbar;
