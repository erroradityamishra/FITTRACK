import { useState, type FormEvent } from "react";
import { getAchievements, getDashboard, getProgress, updateProfile, logWeight, ApiError, type User } from "../api";
import { useAsync } from "../hooks/useAsync";
import { Avatar, CircProg, ProgBar, SectionHeader, I, PageLoading, EmptyState, InlineEmpty, ErrorNote } from "../components/ui";
import { formatDuration, initialsOf } from "../lib/format";

const GOAL_OPTIONS = ["Fat Loss", "Muscle Gain", "Strength", "Maintain", "Endurance"];

export default function Profile({ onUserChange }: { onUserChange: (user: Partial<User>) => void }) {
  const { data, error, loading, reload } = useAsync(async () => {
    const [dashboard, progress, achievements] = await Promise.all([getDashboard(), getProgress(), getAchievements()]);
    return { dashboard, progress, achievements };
  });
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", username: "", goal: "", heightCm: "", targetWeight: "" });
  const [weightInput, setWeightInput] = useState("");
  const [message, setMessage] = useState<{ type: "error" | "ok"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  if (loading && !data) return <PageLoading label="Loading your profile…" />;
  if (!data) return <EmptyState title="Could not load your profile" text={error ?? undefined} actionLabel="Try again" onAction={reload} />;

  const { dashboard, progress, achievements } = data;
  const profile = dashboard.profile;
  const stats = dashboard.stats;
  const xpInLevel = profile.points % 1000;
  const currentWeight = dashboard.weights.at(-1)?.weight ?? null;
  const badgeLabel = profile.level >= 10 ? "Advanced" : profile.level >= 5 ? "Intermediate" : "Beginner";

  const startEditing = () => {
    setForm({
      name: profile.name,
      username: profile.username,
      goal: profile.goal,
      heightCm: profile.heightCm !== null ? String(profile.heightCm) : "",
      targetWeight: profile.targetWeight !== null ? String(profile.targetWeight) : "",
    });
    setEditing(true);
    setMessage(null);
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateProfile({
        name: form.name,
        username: form.username,
        goal: form.goal,
        heightCm: form.heightCm === "" ? null : Number(form.heightCm),
        targetWeight: form.targetWeight === "" ? null : Number(form.targetWeight),
      });
      onUserChange(updated);
      setEditing(false);
      setMessage({ type: "ok", text: "Profile saved." });
      await reload();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof ApiError ? err.message : "Could not save your profile." });
    } finally {
      setSaving(false);
    }
  };

  const logBodyWeight = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const kg = Number(weightInput);
    if (!Number.isFinite(kg) || kg <= 0 || kg > 500) {
      setMessage({ type: "error", text: "Enter a body weight between 0 and 500 kg." });
      return;
    }
    try {
      await logWeight(kg);
      setWeightInput("");
      setMessage({ type: "ok", text: `Weight logged: ${kg} kg` });
      await reload();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not save your weight." });
    }
  };

  const statRows = [
    { icon: "zap", l: "Total Workouts", v: String(stats.totalWorkouts) },
    { icon: "timer", l: "Total Time", v: formatDuration(stats.totalMinutes) },
    { icon: "weight", l: "Logged Volume", v: `${stats.totalVolume.toLocaleString()} kg` },
    { icon: "activity", l: "Avg Session", v: `${stats.averageSessionMinutes} min` },
    { icon: "flame", l: "Calories Burned", v: `${stats.totalCalories.toLocaleString()} kcal` },
    { icon: "trophy", l: "Tracked Lifts", v: String(progress.strength.length) },
  ];

  const inputStyle = { height: 36 };

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {message && (message.type === "error" ? <ErrorNote message={message.text} /> : (
        <div style={{ background: "var(--accent-bg)", border: "1px solid rgba(184,242,40,0.25)", color: "var(--accent)", borderRadius: 10, padding: "10px 14px", fontSize: 12.5 }}>{message.text}</div>
      ))}

      {/* Hero */}
      <div className="card-accent" style={{ padding: 28, position: "relative", overflow: "hidden" }}>
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Avatar init={initialsOf(profile.name)} size={96} ring />
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div>
                <h2 style={{ fontSize: 30, fontWeight: 900, color: "var(--text)", lineHeight: 1 }}>{profile.name}</h2>
                <div style={{ fontSize: 13, color: "var(--text-3)", marginTop: 4 }}>
                  {profile.username ? `@${profile.username} · ` : ""}{profile.email}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                  <span className="badge badge-green">{badgeLabel}</span>
                  <span className="badge badge-purple">Level {profile.level}</span>
                  <span className="streak-badge">🔥 {profile.streak} Day Streak</span>
                  <span className="badge badge-blue">{profile.points.toLocaleString()} XP</span>
                  <span className="badge badge-orange">{profile.goal || "Goal not set"}</span>
                </div>
              </div>
              {!editing && <button className="btn-ghost" onClick={startEditing}><I n="edit" s={13} /> Edit Profile</button>}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10, marginTop: 20 }}>
              {[
                { l: "Height", v: profile.heightCm ? `${profile.heightCm} cm` : "—" },
                { l: "Weight", v: currentWeight !== null ? `${currentWeight.toFixed(1)} kg` : "—" },
                { l: "Target", v: profile.targetWeight !== null ? `${profile.targetWeight} kg` : "—" },
                { l: "XP", v: profile.points.toLocaleString() },
                { l: "Workouts", v: String(stats.totalWorkouts) },
              ].map(item => (
                <div key={item.l} className="card-inset" style={{ padding: "11px 13px" }}>
                  <div style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 3 }}>{item.l}</div>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 800, color: "var(--text)" }}>{item.v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {editing && (
        <form className="card" onSubmit={saveProfile} style={{ padding: 22, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
          <div style={{ gridColumn: "1 / -1" }}><SectionHeader title="Edit Profile" sub="These details personalise your stats and goals" /></div>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "flex", flexDirection: "column", gap: 6 }}>
            Display name
            <input className="input" required minLength={2} maxLength={80} style={inputStyle} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </label>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "flex", flexDirection: "column", gap: 6 }}>
            Username (leaderboard)
            <input className="input" maxLength={30} style={inputStyle} value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} placeholder="yourhandle" />
          </label>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "flex", flexDirection: "column", gap: 6 }}>
            Primary goal
            <select className="select" value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value })}>
              <option value="">Not set</option>
              {GOAL_OPTIONS.map(goal => <option key={goal} value={goal}>{goal}</option>)}
            </select>
          </label>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "flex", flexDirection: "column", gap: 6 }}>
            Height (cm)
            <input className="input" type="number" min="50" max="300" step="0.1" style={inputStyle} value={form.heightCm} onChange={e => setForm({ ...form, heightCm: e.target.value })} />
          </label>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "flex", flexDirection: "column", gap: 6 }}>
            Target weight (kg)
            <input className="input" type="number" min="20" max="400" step="0.1" style={inputStyle} value={form.targetWeight} onChange={e => setForm({ ...form, targetWeight: e.target.value })} />
          </label>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
            <button className="btn-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save Profile"}</button>
            <button className="btn-ghost" type="button" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="card" style={{ padding: 22 }}>
        <SectionHeader title="Log Body Weight" sub="Adds to your weight history for today" />
        <form onSubmit={logBodyWeight} style={{ display: "flex", gap: 8, maxWidth: 420, marginTop: 12 }}>
          <input className="input" type="number" min="1" max="500" step="0.1" placeholder="kg" value={weightInput} onChange={e => setWeightInput(e.target.value)} style={{ height: 36 }} />
          <button className="btn-primary" type="submit">Save Weight</button>
        </form>
      </div>

      <div className="two-col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="card" style={{ padding: 22 }}>
          <SectionHeader title="Workout Statistics" />
          {statRows.map((row, i) => (
            <div key={row.l} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderBottom: i < statRows.length - 1 ? "1px solid var(--border)" : "none" }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--accent-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <I n={row.icon} s={15} c="var(--accent)" />
              </div>
              <span style={{ flex: 1, fontSize: 13, color: "var(--text-2)" }}>{row.l}</span>
              <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 700, color: "var(--text)" }}>{row.v}</span>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="card" style={{ padding: 22 }}>
            <SectionHeader title="Level Progress" sub={`${profile.points.toLocaleString()} total XP`} />
            <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 14 }}>
              <CircProg val={xpInLevel} max={1000} size={84} sw={7}>
                <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontWeight: 800, fontSize: 20, color: "var(--text)", lineHeight: 1 }}>{profile.level}</span>
                <span style={{ fontSize: 10, color: "var(--text-3)", marginTop: 1 }}>Lv.</span>
              </CircProg>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 8 }}>{1000 - xpInLevel} XP to level {profile.level + 1}</div>
                <ProgBar val={xpInLevel} max={1000} h={7} />
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  {[{ l: "Workout", v: "+50" }, { l: "New PR", v: "+200" }].map(item => (
                    <div key={item.l} className="card-inset" style={{ flex: 1, textAlign: "center", padding: "7px 6px" }}>
                      <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 14, fontWeight: 700, color: "var(--accent)" }}>{item.v}</div>
                      <div style={{ fontSize: 10, color: "var(--text-3)" }}>{item.l}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 22 }}>
            <SectionHeader title="Top Logged Lifts" sub="Heaviest completed set per exercise" />
            {progress.prs.length ? progress.prs.slice(0, 5).map((pr, i, arr) => (
              <div key={pr.exercise} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none" }}>
                <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>{pr.exercise}</div>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 800, color: "var(--accent)" }}>{pr.weight} kg × {pr.reps}</div>
              </div>
            )) : <InlineEmpty text="Complete and save weighted sets to see your lifts here." />}
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 22 }}>
        <SectionHeader title="Recent Achievements" sub={`${achievements.earned} of ${achievements.total} unlocked`} />
        {achievements.badges.filter(badge => badge.earned).length === 0 && (
          <InlineEmpty text="Your first badge unlocks after your first completed workout." />
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
          {achievements.badges.filter(badge => badge.earned).slice(0, 6).map(badge => (
            <div key={badge.id} className="achievement earned">
              <div className="achievement-icon" style={{ background: "var(--accent-bg)" }}><span style={{ fontSize: 20 }}>{badge.icon}</span></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text)" }}>{badge.label}</div>
                <div style={{ fontSize: 11, color: "var(--text-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{badge.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
