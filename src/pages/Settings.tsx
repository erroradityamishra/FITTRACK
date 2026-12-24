import { useState, type ReactNode } from "react";
import {
  ApiError, changePassword, deleteAccount, exportData, getDashboard, updateGoals, updatePreferences, updateProfile,
  type Goals, type Preferences, type User,
} from "../api";
import { useAsync } from "../hooks/useAsync";
import { I, PageLoading, EmptyState, ErrorNote } from "../components/ui";

type ToastFn = (msg: string, type?: "success" | "info" | "warning") => void;

const GOAL_OPTIONS = ["Fat Loss", "Muscle Gain", "Strength", "Maintain", "Endurance"];

function Section({ title, icon, children }: { title: string; icon: string; children: ReactNode }) {
  return (
    <div className="card" style={{ padding: "22px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--accent-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <I n={icon} s={16} c="var(--accent)" />
        </div>
        <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--text)" }}>{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Row({ label, sub, last, children }: { label: string; sub?: string; last?: boolean; children: ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, padding: "12px 0", borderBottom: last ? "none" : "1px solid var(--border)" }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 500, color: "var(--text)" }}>{label}</div>
        {sub && <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 2 }}>{sub}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

// A value that turns into an input when "Edit" is pressed and saves on submit.
function EditableRow({ label, value, display, inputType = "text", options, last, onSave }: {
  label: string; value: string; display: string; inputType?: "text" | "number" | "email" | "select"; options?: string[]; last?: boolean;
  onSave: (value: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSave(draft.trim());
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  if (!editing) {
    return (
      <Row label={label} sub={display} last={last}>
        <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => { setDraft(value); setEditing(true); }}>Edit</button>
      </Row>
    );
  }

  return (
    <div style={{ padding: "12px 0", borderBottom: last ? "none" : "1px solid var(--border)" }}>
      <div style={{ fontSize: 13.5, fontWeight: 500, color: "var(--text)", marginBottom: 8 }}>{label}</div>
      <div style={{ display: "flex", gap: 8 }}>
        {inputType === "select" ? (
          <select className="select" value={draft} onChange={e => setDraft(e.target.value)} style={{ flex: 1 }}>
            <option value="">Not set</option>
            {options?.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        ) : (
          <input className="input" type={inputType} value={draft} onChange={e => setDraft(e.target.value)} style={{ flex: 1 }} autoFocus />
        )}
        <button className="btn-primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
        <button className="btn-ghost" disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
      </div>
      {error && <div style={{ color: "var(--red)", fontSize: 12, marginTop: 6 }}>{error}</div>}
    </div>
  );
}

export default function Settings({ toast, onUserChange, onSignOut }: {
  toast: ToastFn; onUserChange: (patch: Partial<User>) => void; onSignOut: () => void;
}) {
  const { data, error, loading, reload, setData } = useAsync(async () => (await getDashboard()).profile);
  const [passwordForm, setPasswordForm] = useState<{ current: string; next: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [pageError, setPageError] = useState<string | null>(null);

  if (loading && !data) return <PageLoading label="Loading settings…" />;
  if (!data) return <EmptyState title="Could not load settings" text={error ?? undefined} actionLabel="Try again" onAction={reload} />;

  const profile = data;

  const applyUser = (updated: User) => {
    setData(updated);
    onUserChange(updated);
  };

  const saveProfileField = (field: "name" | "email" | "username" | "goal" | "targetWeight") => async (value: string) => {
    const payload = field === "targetWeight" ? { targetWeight: value === "" ? null : Number(value) } : { [field]: value };
    try {
      applyUser(await updateProfile(payload as Parameters<typeof updateProfile>[0]));
      toast("Saved");
    } catch (err) {
      throw err instanceof ApiError ? err : new Error("Could not save.");
    }
  };

  const saveGoal = (key: keyof Goals) => async (value: string) => {
    applyUser(await updateGoals({ [key]: Number(value) } as Partial<Goals>));
    toast("Goal updated");
  };

  const togglePref = async (key: keyof Preferences) => {
    try {
      applyUser(await updatePreferences({ [key]: !profile.preferences[key] }));
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update setting", "warning");
    }
  };

  const submitPassword = async () => {
    if (!passwordForm) return;
    try {
      await changePassword(passwordForm.current, passwordForm.next);
      setPasswordForm(null);
      toast("Password updated");
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Could not change password.");
    }
  };

  const removeAccount = async () => {
    try {
      await deleteAccount(deletePassword);
      onSignOut();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Could not delete your account.");
    }
  };

  const doExport = async () => {
    try {
      await exportData();
      toast("Your data export is downloading");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Export failed", "warning");
    }
  };

  const toggles: { key: keyof Preferences; label: string; sub: string }[] = [
    { key: "notifications", label: "Workout Reminders", sub: "Remind me to train on my usual days" },
    { key: "streakAlerts", label: "Streak Alerts", sub: "Warn me before my streak breaks" },
    { key: "sounds", label: "Sound Effects", sub: "Timer and completion sounds" },
  ];
  const privacyToggles: { key: keyof Preferences; label: string; sub: string }[] = [
    { key: "publicProfile", label: "Public Profile", sub: "Others can see your name and level" },
    { key: "leaderboard", label: "Leaderboard Visibility", sub: "Appear in the rankings (needs a username)" },
  ];

  const Toggle = ({ prefKey }: { prefKey: keyof Preferences }) => (
    <button className={`toggle ${profile.preferences[prefKey] ? "on" : ""}`} aria-label={prefKey} onClick={() => togglePref(prefKey)} />
  );

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div>
        <h1 style={{ fontSize: 34, fontWeight: 900, color: "var(--text)", lineHeight: 1 }}>Settings</h1>
        <p style={{ color: "var(--text-3)", marginTop: 5, fontSize: 14 }}>Changes are saved to your account as soon as you confirm them.</p>
      </div>

      {pageError && <ErrorNote message={pageError} />}

      <Section title="Account" icon="user">
        <EditableRow label="Display name" value={profile.name} display={profile.name} onSave={saveProfileField("name")} />
        <EditableRow label="Email" value={profile.email} display={profile.email} inputType="email" onSave={saveProfileField("email")} />
        <EditableRow label="Username" value={profile.username} display={profile.username ? `@${profile.username}` : "Not set — needed for the leaderboard"} onSave={saveProfileField("username")} />
        <Row label="Password" sub="Use at least 8 characters" last>
          {passwordForm ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
              <input className="input" type="password" placeholder="Current password" style={{ width: 170, height: 34 }}
                value={passwordForm.current} onChange={e => setPasswordForm({ ...passwordForm, current: e.target.value })} />
              <input className="input" type="password" placeholder="New password" style={{ width: 170, height: 34 }}
                value={passwordForm.next} onChange={e => setPasswordForm({ ...passwordForm, next: e.target.value })} />
              <button className="btn-primary" style={{ height: 34 }} onClick={submitPassword}>Update</button>
              <button className="btn-ghost" style={{ height: 34 }} onClick={() => setPasswordForm(null)}>Cancel</button>
            </div>
          ) : (
            <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => setPasswordForm({ current: "", next: "" })}>Change</button>
          )}
        </Row>
      </Section>

      <Section title="Goals" icon="target">
        <EditableRow label="Primary goal" value={profile.goal} display={profile.goal || "Not set"} inputType="select" options={GOAL_OPTIONS} onSave={saveProfileField("goal")} />
        <EditableRow label="Target weight (kg)" value={profile.targetWeight !== null ? String(profile.targetWeight) : ""} display={profile.targetWeight !== null ? `${profile.targetWeight} kg` : "Not set"} inputType="number" onSave={saveProfileField("targetWeight")} />
        <EditableRow label="Calorie target" value={String(profile.goals.calories)} display={`${profile.goals.calories.toLocaleString()} kcal/day`} inputType="number" onSave={saveGoal("calories")} />
        <EditableRow label="Protein target" value={String(profile.goals.protein)} display={`${profile.goals.protein} g/day`} inputType="number" onSave={saveGoal("protein")} />
        <EditableRow label="Carbs target" value={String(profile.goals.carbs)} display={`${profile.goals.carbs} g/day`} inputType="number" onSave={saveGoal("carbs")} />
        <EditableRow label="Fat target" value={String(profile.goals.fat)} display={`${profile.goals.fat} g/day`} inputType="number" onSave={saveGoal("fat")} />
        <EditableRow label="Water target" value={String(profile.goals.waterMl)} display={`${(profile.goals.waterMl / 1000).toFixed(1)} L/day`} inputType="number" onSave={saveGoal("waterMl")} />
        <EditableRow label="Weekly workout target" value={String(profile.goals.weeklyWorkouts)} display={`${profile.goals.weeklyWorkouts} sessions/week`} inputType="number" onSave={saveGoal("weeklyWorkouts")} />
        <EditableRow label="Weekly burn target" value={String(profile.goals.weeklyBurnKcal)} display={`${profile.goals.weeklyBurnKcal.toLocaleString()} kcal/week`} inputType="number" last onSave={saveGoal("weeklyBurnKcal")} />
      </Section>

      <Section title="Notifications" icon="bell">
        {toggles.map((item, i) => (
          <Row key={item.key} label={item.label} sub={item.sub} last={i === toggles.length - 1}>
            <Toggle prefKey={item.key} />
          </Row>
        ))}
      </Section>

      <Section title="Privacy" icon="shield">
        {privacyToggles.map((item, i) => (
          <Row key={item.key} label={item.label} sub={item.sub} last={i === privacyToggles.length - 1}>
            <Toggle prefKey={item.key} />
          </Row>
        ))}
      </Section>

      <div className="card" style={{ padding: "22px 24px", borderColor: "rgba(255,82,82,0.15)" }}>
        <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--red)", marginBottom: 16 }}>Danger Zone</h3>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <button className="btn-ghost" onClick={doExport}>Export Data</button>
          <button className="btn-ghost" onClick={onSignOut}>Sign out</button>
          {!deleting ? (
            <button className="btn-danger" onClick={() => setDeleting(true)}>Delete Account</button>
          ) : (
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input className="input" type="password" placeholder="Enter your password" style={{ width: 200, height: 36 }}
                value={deletePassword} onChange={e => setDeletePassword(e.target.value)} />
              <button className="btn-danger" disabled={!deletePassword} onClick={removeAccount}>Permanently delete</button>
              <button className="btn-ghost" onClick={() => { setDeleting(false); setDeletePassword(""); }}>Cancel</button>
            </div>
          )}
        </div>
        <p style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 14 }}>
          Export downloads every workout, weight, measurement and food entry as a JSON file. Deleting your account removes all of them permanently.
        </p>
      </div>
    </div>
  );
}
