import { useCallback, useEffect, useRef, useState, type ReactElement } from "react";
import { ApiError, getMe, getToken, logout, SESSION_EXPIRED_EVENT, type User } from "./api";
import { I, Avatar, Toast } from "./components/ui";
import { initialsOf } from "./lib/format";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import WorkoutPage from "./pages/Workout";
import Exercises from "./pages/Exercises";
import Progress from "./pages/Progress";
import Nutrition from "./pages/Nutrition";
import Leaderboard from "./pages/Leaderboard";
import Achievements from "./pages/Achievements";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";

/* ─────────────────────────────────────────────────────────────────────────────
   SIDEBAR
───────────────────────────────────────────────────────────────────────────── */
const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "home", group: "main" },
  { id: "workout", label: "Workout", icon: "dumbbell", group: "main" },
  { id: "exercises", label: "Exercises", icon: "list", group: "main" },
  { id: "progress", label: "Progress", icon: "chart", group: "track" },
  { id: "nutrition", label: "Nutrition", icon: "leaf", group: "track" },
  { id: "leaderboard", label: "Leaderboard", icon: "bar3", group: "social" },
  { id: "achievements", label: "Achievements", icon: "star", group: "social" },
  { id: "profile", label: "Profile", icon: "user", group: "account" },
  { id: "settings", label: "Settings", icon: "gear", group: "account" },
];

const GROUP_LABELS: Record<string, string> = {
  main: "Training", track: "Tracking", social: "Community", account: "Account",
};

function Sidebar({ active, onNav, user, onSignOut }: {
  active: string; onNav: (page: string) => void; user: User; onSignOut: () => void;
}) {
  let lastGroup = "";
  return (
    <aside className="sidebar">
      <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "4px 8px 22px" }}>
        <div className="logo-mark"><I n="zap" s={18} c="#060608" /></div>
        <span className="logo-label" style={{ fontFamily: "Barlow Condensed, sans-serif", fontWeight: 900, fontSize: 22, letterSpacing: "0.03em", color: "var(--text)" }}>FitTrack</span>
      </div>

      <nav style={{ flex: 1, display: "flex", flexDirection: "column", gap: 1 }}>
        {NAV.map(item => {
          const showLabel = item.group !== lastGroup;
          if (showLabel) lastGroup = item.group;
          return (
            <div key={item.id}>
              {showLabel && <div className="nav-section-label">{GROUP_LABELS[item.group]}</div>}
              <button className={`nav-item ${active === item.id ? "active" : ""}`} onClick={() => onNav(item.id)}>
                <I n={item.icon} s={16} c={active === item.id ? "var(--accent)" : "var(--text-3)"} />
                <span className="nav-label">{item.label}</span>
              </button>
            </div>
          );
        })}
      </nav>

      <div className="divider" style={{ margin: "14px 0" }} />

      <div className="user-row" style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", padding: "6px 8px", borderRadius: "var(--radius-xs)" }}
        onClick={() => onNav("profile")}>
        <Avatar init={initialsOf(user.name)} size={34} />
        <div className="user-text" style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name}</div>
          <div style={{ fontSize: 10.5, color: "var(--text-3)" }}>Lv.{user.level} · {user.points.toLocaleString()} pts</div>
        </div>
      </div>
      <button className="btn-ghost" style={{ marginTop: 8, width: "100%", justifyContent: "center", fontSize: 12 }} onClick={onSignOut}>
        Sign out
      </button>
    </aside>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   APP ROOT
───────────────────────────────────────────────────────────────────────────── */
interface ToastEntry { id: number; msg: string; type?: "success" | "info" | "warning" }

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() => Boolean(getToken()));
  const [notice, setNotice] = useState<string | undefined>();
  const [page, setPage] = useState("dashboard");
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const toastId = useRef(0);

  // Restore the session from the saved token on first load.
  useEffect(() => {
    if (!getToken()) return;
    getMe()
      .then(setUser)
      .catch(error => {
        if (error instanceof ApiError && error.status === 401) {
          logout();
        } else {
          setNotice(error instanceof Error ? error.message : "Could not restore your session.");
        }
      })
      .finally(() => setChecking(false));
  }, []);

  // Any 401 from the API (expired token) sends the user back to sign-in.
  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setNotice("Your session has expired. Please sign in again.");
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const nav = useCallback((next: string) => setPage(next), []);
  const toast = useCallback((msg: string, type: "success" | "info" | "warning" = "success") => {
    const id = ++toastId.current;
    setToasts(current => [...current, { id, msg, type }]);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts(current => current.filter(item => item.id !== id)), []);

  const patchUser = useCallback((patch: Partial<User>) => {
    setUser(current => (current ? { ...current, ...patch } : current));
  }, []);

  const signOut = useCallback(() => {
    logout();
    setUser(null);
    setPage("dashboard");
    setNotice("You have been signed out.");
  }, []);

  if (checking) {
    return <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", color: "var(--text-3)", fontSize: 14 }}>Loading FitTrack…</div>;
  }

  if (!user) {
    return (
      <AuthPage
        notice={notice}
        onAuthenticated={signedIn => {
          setNotice(undefined);
          setUser(signedIn);
          setPage("dashboard");
        }}
      />
    );
  }

  const pages: Record<string, ReactElement> = {
    dashboard: <Dashboard nav={nav} />,
    workout: <WorkoutPage toast={toast} onUserChange={patchUser} />,
    exercises: <Exercises toast={toast} />,
    progress: <Progress toast={toast} />,
    nutrition: <Nutrition toast={toast} />,
    leaderboard: <Leaderboard onNavigate={nav} />,
    achievements: <Achievements />,
    profile: <Profile onUserChange={patchUser} />,
    settings: <Settings toast={toast} onUserChange={patchUser} onSignOut={signOut} />,
  };

  return (
    <div className="app-shell">
      <Sidebar active={page} onNav={nav} user={user} onSignOut={signOut} />
      <main className="main-content" key={page}>
        {pages[page] ?? pages.dashboard}
        <div style={{ height: 48 }} />
      </main>
      <div style={{ position: "fixed", bottom: 24, right: 24, display: "flex", flexDirection: "column", gap: 10, zIndex: 1000 }}>
        {toasts.map(item => (
          <Toast key={item.id} msg={item.msg} type={item.type} onClose={() => dismissToast(item.id)} />
        ))}
      </div>
    </div>
  );
}
