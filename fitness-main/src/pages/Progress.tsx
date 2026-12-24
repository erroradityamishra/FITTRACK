import { useState, type FormEvent } from "react";
import { getDashboard, getProgress, logMeasurement, logWeight, ApiError } from "../api";
import { useAsync } from "../hooks/useAsync";
import { LineChart, SectionHeader, DonutChart, PageLoading, EmptyState, InlineEmpty, ErrorNote, I } from "../components/ui";
import { formatDay, monthLabel, round1 } from "../lib/format";

type Tab = "weight" | "strength" | "body" | "records";
const MEASURE_FIELDS = [
  { key: "chest", label: "Chest" },
  { key: "waist", label: "Waist" },
  { key: "hips", label: "Hips" },
  { key: "thighs", label: "Thighs" },
  { key: "arms", label: "Arms" },
  { key: "calves", label: "Calves" },
] as const;
const DONUT_COLORS = ["var(--accent)", "var(--blue)", "var(--orange)", "var(--purple)", "var(--teal)", "var(--red)"];

export default function Progress({ toast }: { toast: (msg: string, type?: "success" | "info" | "warning") => void }) {
  const [tab, setTab] = useState<Tab>("weight");
  const [actionError, setActionError] = useState<string | null>(null);
  const [measureInput, setMeasureInput] = useState<Record<string, string>>({});
  const [savingMeasure, setSavingMeasure] = useState(false);

  const { data, error, loading, reload } = useAsync(async () => {
    const [progress, dashboard] = await Promise.all([getProgress(), getDashboard()]);
    return { progress, profile: dashboard.profile };
  });

  if (loading && !data) return <PageLoading label="Loading your progress…" />;
  if (!data) return <EmptyState title="Could not load progress" text={error ?? undefined} actionLabel="Try again" onAction={reload} />;

  const { progress, profile } = data;
  const weights = progress.weights;
  const first = weights[0];
  const last = weights.at(-1);
  const change = first && last && weights.length > 1 ? round1(last.weight - first.weight) : null;

  // Average change per week over the last 14 days.
  const cutoff = new Date(Date.parse(`${progress.today}T00:00:00Z`) - 13 * 86_400_000).toISOString().slice(0, 10);
  const recent = weights.filter(entry => entry.date >= cutoff);
  const weeklyRate = recent.length > 1
    ? round1(((recent.at(-1)!.weight - recent[0].weight) / Math.max(1, (Date.parse(recent.at(-1)!.date) - Date.parse(recent[0].date)) / 86_400_000)) * 7)
    : null;
  const bmi = last && profile.heightCm ? round1(last.weight / ((profile.heightCm / 100) ** 2)) : null;

  const logBodyWeight = async () => {
    const value = window.prompt("Enter your weight in kg");
    if (!value?.trim()) return;
    const kg = Number(value);
    if (!Number.isFinite(kg) || kg <= 0 || kg > 500) {
      setActionError("Enter a valid weight between 0 and 500 kg.");
      return;
    }
    try {
      await logWeight(kg);
      setActionError(null);
      toast(`Weight logged: ${kg} kg`);
      await reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not save your weight.");
    }
  };

  const saveMeasurements = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload: Partial<Record<(typeof MEASURE_FIELDS)[number]["key"], number>> = {};
    for (const field of MEASURE_FIELDS) {
      const raw = measureInput[field.key];
      if (raw?.trim()) payload[field.key] = Number(raw);
    }
    if (!Object.keys(payload).length) {
      setActionError("Enter at least one measurement.");
      return;
    }
    setSavingMeasure(true);
    try {
      await logMeasurement(payload);
      setMeasureInput({});
      setActionError(null);
      toast("Measurements saved");
      await reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not save measurements.");
    } finally {
      setSavingMeasure(false);
    }
  };

  const wtSeries = weights.slice(-12);
  const firstMeasure = progress.measurements[0];
  const latestMeasure = progress.measurements.at(-1);
  const frequencyMax = Math.max(1, ...progress.monthlyFrequency.map(month => month.sessions));

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div>
        <h1 style={{ fontSize: 34, fontWeight: 900, color: "var(--text)", lineHeight: 1 }}>Progress Analytics</h1>
        <p style={{ color: "var(--text-3)", marginTop: 5, fontSize: 14 }}>
          {progress.trackingSince
            ? `Tracking since ${formatDay(progress.trackingSince, { month: "short", day: "numeric", year: "numeric" })} · ${progress.totalSessions} session${progress.totalSessions === 1 ? "" : "s"} logged`
            : "Log a workout or your weight to start tracking"}
        </p>
      </div>

      {actionError && <ErrorNote message={actionError} />}

      <div className="tab-bar">
        {([["weight", "Weight"], ["strength", "Strength"], ["body", "Body Comp"], ["records", "Records"]] as const).map(([key, label]) => (
          <button key={key} className={`tab ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === "weight" && (
        <div className="two-col" style={{ display: "grid", gridTemplateColumns: "1fr 260px", gap: 16 }}>
          <div className="card" style={{ padding: "22px 24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, gap: 12 }}>
              <SectionHeader title="Weight Progress" sub="One entry per day · most recent 12 shown" action="Log Weight +" onAction={logBodyWeight} />
              <div style={{ textAlign: "right" }}>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 28, fontWeight: 900, color: change !== null && change <= 0 ? "var(--accent)" : "var(--orange)", lineHeight: 1 }}>
                  {change !== null ? `${change > 0 ? "+" : ""}${change} kg` : "—"}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>change since first entry</div>
              </div>
            </div>
            {wtSeries.length >= 2
              ? <LineChart data={wtSeries.map(entry => entry.weight)} labels={wtSeries.map(entry => entry.date.slice(5).replace("-", "/"))} h={190} />
              : <InlineEmpty text="Log at least two weigh-ins to see your trend." />}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { l: "Start Weight", v: first ? `${first.weight.toFixed(1)} kg` : "—", s: first ? formatDay(first.date) : "No entry", hi: false },
              { l: "Current Weight", v: last ? `${last.weight.toFixed(1)} kg` : "—", s: last ? formatDay(last.date) : "No entry", hi: true },
              { l: "Target Weight", v: profile.targetWeight !== null ? `${profile.targetWeight} kg` : "Not set", s: profile.targetWeight !== null ? "Set in Profile" : "Add one in Profile", hi: false },
              { l: "Weekly Rate", v: weeklyRate !== null ? `${weeklyRate > 0 ? "+" : ""}${weeklyRate} kg` : "—", s: "Average over the last 14 days", hi: false },
              { l: "BMI", v: bmi !== null ? String(bmi) : "—", s: profile.heightCm ? "From your height and weight" : "Add your height in Profile", hi: false },
            ].map(stat => (
              <div key={stat.l} className={stat.hi ? "card-accent" : "card-inset"} style={{ padding: "13px 15px" }}>
                <div style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 3 }}>{stat.l}</div>
                <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 800, color: stat.hi ? "var(--accent)" : "var(--text)" }}>{stat.v}</div>
                <div style={{ fontSize: 10.5, color: "var(--text-3)", marginTop: 2 }}>{stat.s}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "strength" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {progress.strength.length === 0 && (
            <EmptyState title="No strength data yet" text="Complete weighted sets in a workout and your estimated 1RM trend for each lift will appear here." />
          )}
          {progress.strength.map(lift => (
            <div key={lift.name} className="card" style={{ padding: "22px 24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 12 }}>
                <SectionHeader title={lift.name} sub={`Estimated 1RM by month · ${lift.sessions} session${lift.sessions === 1 ? "" : "s"}`} />
                {lift.series.length >= 2 && (
                  <span className={`badge ${lift.gain >= 0 ? "badge-green" : "badge-red"}`}>
                    <I n={lift.gain >= 0 ? "trendUp" : "arrowD"} s={10} c={lift.gain >= 0 ? "var(--accent)" : "var(--red)"} />
                    {lift.gain > 0 ? "+" : ""}{lift.gain} kg
                  </span>
                )}
              </div>
              {lift.series.length >= 2
                ? <LineChart data={lift.series.map(point => point.value)} labels={lift.series.map(point => monthLabel(point.month))} h={130} color="var(--accent)" />
                : <InlineEmpty text="Log this lift in at least two different months to see the trend." />}
            </div>
          ))}
        </div>
      )}

      {tab === "body" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="two-col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div className="card" style={{ padding: "22px 24px" }}>
              <SectionHeader title="Muscle Group Distribution" sub="Share of completed sets by muscle" />
              {progress.muscleDistribution.length === 0
                ? <InlineEmpty text="Complete workouts to see how your training is split across muscle groups." />
                : (
                  <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 12 }}>
                    <DonutChart segs={progress.muscleDistribution.map((item, i) => ({ label: item.label, v: item.value, color: DONUT_COLORS[i % DONUT_COLORS.length] }))} size={144} />
                    <div style={{ flex: 1 }}>
                      {progress.muscleDistribution.map((item, i) => (
                        <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 9 }}>
                          <div style={{ width: 9, height: 9, borderRadius: 3, background: DONUT_COLORS[i % DONUT_COLORS.length], flexShrink: 0 }} />
                          <span style={{ flex: 1, fontSize: 12.5, color: "var(--text-2)" }}>{item.label}</span>
                          <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 12, fontWeight: 600, color: "var(--text)" }}>{item.value}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>

            <div className="card" style={{ padding: "22px 24px" }}>
              <SectionHeader title="Body Measurements" sub={firstMeasure ? `Compared with ${formatDay(firstMeasure.date)}` : "Record your first set below"} />
              {latestMeasure ? (
                <div style={{ marginTop: 6 }}>
                  {MEASURE_FIELDS.map((field, i, arr) => {
                    const now = latestMeasure[field.key];
                    const before = firstMeasure?.[field.key];
                    const diff = now !== undefined && before !== undefined ? round1(now - before) : null;
                    return (
                      <div key={field.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none" }}>
                        <span style={{ fontSize: 13, color: "var(--text-2)" }}>{field.label}</span>
                        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                          <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{now !== undefined ? `${now} cm` : "—"}</span>
                          {diff !== null && diff !== 0 && (
                            <span className={`badge ${diff > 0 ? "badge-green" : "badge-red"}`} style={{ fontSize: 10 }}>{diff > 0 ? "+" : ""}{diff} cm</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <InlineEmpty text="No measurements recorded yet." />
              )}
              <form onSubmit={saveMeasurements} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 14 }}>
                {MEASURE_FIELDS.map(field => (
                  <label key={field.key} style={{ fontSize: 11, color: "var(--text-3)", display: "flex", flexDirection: "column", gap: 4 }}>
                    {field.label} (cm)
                    <input className="input" type="number" min="1" max="300" step="0.1" style={{ height: 32 }}
                      value={measureInput[field.key] ?? ""}
                      onChange={event => setMeasureInput(current => ({ ...current, [field.key]: event.target.value }))} />
                  </label>
                ))}
                <button className="btn-primary" type="submit" disabled={savingMeasure} style={{ gridColumn: "1 / -1", justifyContent: "center", marginTop: 4 }}>
                  {savingMeasure ? "Saving…" : "Save Measurements"}
                </button>
              </form>
            </div>
          </div>

          <div className="card" style={{ padding: "22px 24px" }}>
            <SectionHeader title="Monthly Workout Frequency" sub="Sessions per month · last 12 months" />
            <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 130, marginTop: 14 }}>
              {progress.monthlyFrequency.map(month => (
                <div key={month.month} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 10, color: "var(--text-3)", fontFamily: "JetBrains Mono, monospace" }}>{month.sessions || ""}</span>
                  <div style={{ width: "100%", height: Math.max(3, (month.sessions / frequencyMax) * 100), borderRadius: 4, background: month.sessions ? "var(--accent)" : "var(--card-3)", opacity: month.sessions ? 0.9 : 1 }} />
                  <span style={{ fontSize: 10, color: "var(--text-4)" }}>{monthLabel(month.month)}</span>
                </div>
              ))}
            </div>
            {progress.monthlyFrequency.every(month => month.sessions === 0) && (
              <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 10 }}>No sessions in the last 12 months yet.</p>
            )}
          </div>
        </div>
      )}

      {tab === "records" && (
        <div>
          {progress.prs.length === 0 ? (
            <EmptyState title="No personal records yet" text="A record is set when a completed weighted set beats your previous best for that exercise." />
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }} className="three-col">
              {progress.prs.map(pr => (
                <div key={pr.exercise} className="card-accent card-interactive" style={{ padding: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 9, background: "var(--accent-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <I n="trophy" s={16} c="var(--accent)" />
                    </div>
                    <span style={{ fontSize: 10, color: "var(--text-3)", fontFamily: "JetBrains Mono, monospace" }}>{formatDay(pr.day)}</span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-2)", marginBottom: 4 }}>{pr.exercise}</div>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 26, fontWeight: 900, color: "var(--accent)", lineHeight: 1 }}>{pr.weight} kg</div>
                  <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>× {pr.reps} reps</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
