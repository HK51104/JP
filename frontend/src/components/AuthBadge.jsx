import { LogOut } from "lucide-react";
import { useAuth } from "../lib/AuthContext";

export default function AuthBadge() {
  const { session, logout } = useAuth();
  if (!session) return null;
  return (
    <button
      type="button"
      onClick={logout}
      title={session.guest ? "Leave guest mode" : "Log out"}
      className="inline-flex items-center gap-2 rounded-full border border-orange-500/40 px-3 py-1.5 text-xs font-semibold text-orange-600 hover:bg-orange-500/10 dark:text-orange-400"
    >
      <LogOut className="h-3.5 w-3.5" />
      {session.guest ? "Guest · Log in" : "Log out"}
    </button>
  );
}
