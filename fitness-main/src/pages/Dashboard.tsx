import { getDashboard } from "../api";
import { useAsync } from "../hooks/useAsync";
import {
  I, Avatar, CircProg, ProgBar, LineChart, GroupedBars, StatTile, SectionHeader,
  PageLoading, EmptyState, InlineEmpty, ErrorNote,
} from "../components/ui";
import { daysAgoLabel, formatDateTime, formatDay, initialsOf, round1 } from "../lib/format";

export default function Dashboard({ nav }: { nav: (page: string) => void }) {
  const { data, error, loading, reload } = useAsync(() => getDashboard());

  if (loading && !data) return <PageLoading label="Loading your dashboard…" />;
  if (!data) {
    return <EmptyState title="Could not load your dashboard" text={error ?? undefined} actionLabel="Try again" onAction={reload} />;
  }

  const { profile, stats, weights, workouts, weeklyActivity, goalProgress, firstMeasurement, latestMeasurement, today } = data;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = profile.name.split(" ")[0];
  const currentWeight = weights.at(-1)?.weight ?? null;
  const weightSeries = weights.slice(-14);
  const weightChange = weights.length >= 2 ? round1(weights.at(-1)!.weight - weights[0].weight) : null;
  const lastWorkout = workouts[0] ?? null;
  const weeklyTarget = profile.goals.weeklyWorkouts;
  const weekRange = weeklyActivity.length
    ? `${formatDay(weeklyActivity[0].day)} – ${formatDay(weeklyActivity.at(-1)!.day)}`
    : "Last 7 days";

  const weightPct = goalProgress?.percent ?? 0;
  const workoutPct = Math.min(100, Math.round((stats.weeklyWorkouts / Math.max(1, weeklyTarget)) * 100));

  const challenges = [
    { ico: "🏋️", l: `${weeklyTarget} Workouts this week`, v: stats.weeklyWorkouts, max: weeklyTarget, c: "var(--accent)", fmt: (n: number) => String(n) },
    { ico: "🔥", l: `Burn ${profile.goals.weeklyBurnKcal.toLocaleString()} kcal`, v: stats.weeklyCalories, max: profile.goals.weeklyBurnKcal, c: "var(--orange)", fmt: (n: number) => n.toLocaleString() },
    { ico: "📅", l: "7-Day Consistency", v: stats.activeDaysThisWeek, max: 7, c: "var(--blue)", fmt: (n: number) => String(n) },
  ];

  const bodyTiles = [
    { label: "Waist", key: "waist" as const },
    { label: "Chest", key: "chest" as const },
  ].map(tile => {
    const now = latestMeasurement?.[tile.key];
    const before = firstMeasurement?.[tile.key];
    const change = now !== undefined && before !== undefined ? round1(now - before) : null;
    return { ...tile, now, change };
  });

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 34, fontWeight: 900, color: "var(--text)", lineHeight: 1, letterSpacing: "0.01em" }}>
            {greeting}, {firstName}
          </h1>
          <p style={{ color: "var(--text-3)", marginTop: 5, fontSize: 14 }}>
            {stats.streak > 0
              ? <>{stats.streak}-day streak — keep it going. <span style={{ color: "var(--orange)" }}>🔥</span></>
              : "No streak yet — log a workout today to start one."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="btn-icon" aria-label="Notifications"><I n="bell" s={16} /></button>
          <div
            onClick={() => nav("profile")}
            style={{ display: "flex", alignItems: "center", gap: 10, background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, padding: "7px 13px 7px 7px", cursor: "pointer" }}
          >
            <Avatar init={initialsOf(profile.name)} size={33} />
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)" }}>{profile.name}</div>
              <div style={{ fontSize: 10.5, color: "var(--text-3)" }}>Level {profile.level} · {profile.points.toLocaleString()} pts</div>
            </div>
          </div>
        </div>
      </div>

      {error && <ErrorNote message={error} />}

      {/* Stat grid */}
      <div className="stat-grid-4" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
        <StatTile
          icon="weight" label="Current Weight"
          value={currentWeight !== null ? currentWeight.toFixed(1) : "—"} unit={currentWeight !== null ? "kg" : undefined}
          sub={currentWeight !== null ? "From your weight log" : "Log your first weight in Progress"}
          spark={weightSeries.length >= 2 ? weightSeries.map(w => w.weight) : undefined}
        />
        <StatTile
          icon="dumbbell" label="Weekly Workouts" value={String(stats.weeklyWorkouts)} unit={`/ ${weeklyTarget}`}
          sub="Last 7 days" spark={weeklyActivity.map(day => day.workouts)} accent="blue"
        />
        <StatTile
          icon="zap" label="Calories Burned" value={stats.weeklyCalories.toLocaleString()} unit="kcal"
          sub="Last 7 days" spark={weeklyActivity.map(day => day.calories)} accent="orange"
        />
        <StatTile
          icon="flame" label="Workout Streak" value={String(stats.streak)} unit="days"
          sub={`Longest: ${stats.longestStreak} days`} accent="red"
        />
      </div>

      <div className="two-col" style={{ display: "grid", gridTemplateColumns: "1fr 330px", gap: 16 }}>
        {/* Left column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card" style={{ padding: "22px 24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <SectionHeader title="Weekly Activity" sub={weekRange} />
              <div style={{ display: "flex", gap: 14, fontSize: 11, color: "var(--text-3)" }}>
                <span style={{ display: "flex", gap: 5, alignItems: "center" }}>
                  <span style={{ width: 8, height: 8, background: "var(--accent)", borderRadius: 2, display: "inline-block" }} />Workouts
                </span>
                <span style={{ display: "flex", gap: 5, alignItems: "center" }}>
                  <span style={{ width: 8, height: 8, background: "var(--blue)", opacity: 0.7, borderRadius: 2, display: "inline-block" }} />Calories (00s)
                </span>
              </div>
            </div>
            <GroupedBars
              data={weeklyActivity.map(day => ({ a: day.workouts, b: Math.round(day.calories / 100) }))}
              labels={weeklyActivity.map(day => day.label)}
              h={150}
            />
          </div>

          <div className="card" style={{ padding: "22px 24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
              <SectionHeader
                title="Weight Trend"
                sub={weightChange !== null ? `${weights.length} entries · ${weightChange > 0 ? "+" : ""}${weightChange} kg overall` : "Needs at least two entries"}
              />
              {weightChange !== null && (
                <span className={`badge ${weightChange <= 0 ? "badge-green" : "badge-orange"}`}>
                  {weightChange < 0 ? "Trending down" : weightChange > 0 ? "Trending up" : "Steady"}
                </span>
              )}
            </div>
            {weightSeries.length >= 2
              ? <LineChart
                  data={weightSeries.map(w => w.weight)}
                  labels={weightSeries.map((w, i) => (i % 2 === 0 ? w.date.slice(5).replace("-", "/") : ""))}
                  h={140}
                />
              : <InlineEmpty text="Log your weight on the Progress page to see your trend here." />}
          </div>

          <div className="card" style={{ padding: "22px 24px" }}>
            <SectionHeader title="Recent Activity" action={workouts.length ? "View all →" : undefined} onAction={() => nav("progress")} />
            {workouts.length === 0 && <InlineEmpty text="No workouts logged yet. Finish a session on the Workout page and it will appear here." />}
            {workouts.slice(0, 4).map((workout, i, arr) => (
              <div key={workout.id} style={{ display: "flex", alignItems: "center", gap: 13, padding: "11px 0", borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none" }}>
                <div style={{ width: 36, height: 36, borderRadius: 9, background: "var(--accent-bg)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <I n="zap" s={16} c="var(--accent)" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 2 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{workout.name}</span>
                    {workout.prs.length > 0 && <span className="pr-badge">PR</span>}
                  </div>
                  <span style={{ fontSize: 11, color: "var(--text-3)" }}>{formatDateTime(workout.date)}</span>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)" }}>{workout.duration} min</div>
                  <div style={{ fontSize: 11, color: "var(--text-3)" }}>{workout.calories} kcal</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card-accent" style={{ padding: 20 }}>
            <SectionHeader title="Quick Start" />
            <div className="card-inset" style={{ padding: 14, marginBottom: 14 }}>
              {lastWorkout ? (
                <>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "var(--text)" }}>{lastWorkout.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 3, marginBottom: 8 }}>
                    Last session · {daysAgoLabel(lastWorkout.day, today)}
                  </div>
                  {lastWorkout.exercises.slice(0, 5).map((exercise, i, arr) => (
                    <div key={`${exercise.name}-${i}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none" }}>
                      <div style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--border-3)", flexShrink: 0 }} />
                      <span style={{ fontSize: 12, color: "var(--text-2)" }}>{exercise.name}</span>
                      <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-3)", fontFamily: "JetBrains Mono, monospace" }}>{exercise.sets.length} sets</span>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "var(--text)" }}>No workout yet</div>
                  <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>Build your first session on the Workout page.</div>
                </>
              )}
            </div>
            <button className="btn-primary" style={{ width: "100%", justifyContent: "center" }} onClick={() => nav("workout")}>
              <I n="zap" s={15} c="#060608" /> {lastWorkout ? "Start Workout" : "Build a Workout"}
            </button>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <SectionHeader title="Goal Progress" />
            <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 14 }}>
              <CircProg val={weightPct} max={100} size={88} sw={7}>
                <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontWeight: 800, fontSize: 17, color: "var(--text)", lineHeight: 1 }}>
                  {currentWeight !== null ? currentWeight.toFixed(1) : "—"}
                </span>
                <span style={{ fontSize: 10, color: "var(--text-3)", marginTop: 1 }}>kg</span>
              </CircProg>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 3 }}>Weight Goal</div>
                <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 10 }}>
                  {profile.targetWeight !== null
                    ? goalProgress
                      ? `Target ${profile.targetWeight} kg · ${Math.abs(goalProgress.remaining)} kg ${goalProgress.remaining > 0 ? "to go" : "past target"}`
                      : `Target ${profile.targetWeight} kg`
                    : "Set a target weight in Profile"}
                </div>
                {[
                  { l: "Weight goal", v: weightPct, c: "var(--accent)" },
                  { l: "Weekly workouts", v: workoutPct, c: "var(--blue)" },
                ].map((g, i) => (
                  <div key={g.l} style={{ marginBottom: i === 0 ? 8 : 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-3)", marginBottom: 4 }}>
                      <span>{g.l}</span><span style={{ color: g.c, fontWeight: 600 }}>{g.v}%</span>
                    </div>
                    <ProgBar val={g.v} max={100} h={5} color={g.c} />
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {bodyTiles.map(tile => (
                <div key={tile.label} className="card-inset" style={{ padding: "10px 12px" }}>
                  <div style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3 }}>{tile.label}</div>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "var(--text)" }}>
                    {tile.now !== undefined ? `${tile.now} cm` : "—"}
                  </div>
                  <div style={{ fontSize: 10, color: tile.change === null ? "var(--text-4)" : tile.change <= 0 ? "var(--accent)" : "var(--orange)", marginTop: 4 }}>
                    {tile.change === null ? "Log measurements in Profile" : `${tile.change > 0 ? "+" : ""}${tile.change} cm since first`}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <SectionHeader title="Weekly Challenges" />
            {challenges.map((ch, i) => (
              <div key={ch.l} style={{ marginBottom: i < challenges.length - 1 ? 12 : 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                  <span style={{ fontSize: 12.5, color: "var(--text-2)", display: "flex", alignItems: "center", gap: 7 }}>{ch.ico} {ch.l}</span>
                  <span style={{ fontSize: 11, color: "var(--text-3)", fontFamily: "JetBrains Mono, monospace" }}>{ch.fmt(ch.v)}/{ch.fmt(ch.max)}</span>
                </div>
                <ProgBar val={ch.v} max={Math.max(1, ch.max)} h={6} color={ch.c} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
