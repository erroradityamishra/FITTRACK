import { useState, type FormEvent } from "react";
import { ApiError, login, signup, type User } from "../api";
import { I } from "../components/ui";

type Mode = "login" | "signup";

export default function AuthPage({ notice, onAuthenticated }: { notice?: string; onAuthenticated: (user: User) => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(notice ?? null);
  const [busy, setBusy] = useState(false);

  const isSignup = mode === "signup";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const user = isSignup
        ? await signup({ name, email, password })
        : await login({ email, password });
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 11, marginBottom: 28 }}>
          <div className="logo-mark"><I n="zap" s={18} c="#060608" /></div>
          <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontWeight: 900, fontSize: 28, letterSpacing: "0.03em", color: "var(--text)" }}>FitTrack</span>
        </div>

        <div className="card" style={{ padding: 28 }}>
          <div className="tab-bar" style={{ marginBottom: 22, width: "100%" }}>
            <button type="button" className={`tab ${!isSignup ? "active" : ""}`} style={{ flex: 1 }} onClick={() => switchMode("login")}>Sign in</button>
            <button type="button" className={`tab ${isSignup ? "active" : ""}`} style={{ flex: 1 }} onClick={() => switchMode("signup")}>Create account</button>
          </div>

          <h1 style={{ fontSize: 26, fontWeight: 900, color: "var(--text)", lineHeight: 1.1 }}>
            {isSignup ? "Start tracking today" : "Welcome back"}
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-3)", marginTop: 6, marginBottom: 22 }}>
            {isSignup ? "Your workouts, weight and nutrition are saved to your own account." : "Sign in to see your training data."}
          </p>

          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {isSignup && (
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "var(--text-2)" }}>
                Full name
                <input className="input" required minLength={2} autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Alex Johnson" />
              </label>
            )}
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "var(--text-2)" }}>
              Email
              <input className="input" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "var(--text-2)" }}>
              Password
              <input
                className="input"
                type="password"
                required
                minLength={isSignup ? 8 : 1}
                autoComplete={isSignup ? "new-password" : "current-password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={isSignup ? "At least 8 characters" : "Your password"}
              />
            </label>

            {error && (
              <div style={{ background: "var(--red-bg)", border: "1px solid rgba(255,82,82,0.25)", color: "var(--red)", borderRadius: 10, padding: "10px 14px", fontSize: 12.5 }}>
                {error}
              </div>
            )}

            <button className="btn-primary" type="submit" disabled={busy} style={{ justifyContent: "center", marginTop: 4 }}>
              {busy ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
            </button>
          </form>
        </div>

        <p style={{ textAlign: "center", fontSize: 11.5, color: "var(--text-4)", marginTop: 18 }}>
          Passwords are hashed and never stored in plain text.
        </p>
      </div>
    </div>
  );
}
