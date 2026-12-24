import { useEffect, useMemo, useState } from "react";
import {
  createExercise, getDashboard, getExercises, saveWorkout,
  type Exercise, type SetRow, type User, type Workout,
} from "../api";
import { useAsync } from "../hooks/useAsync";
import ExerciseForm from "../components/ExerciseForm";
import { I, ProgBar, EmptyState, PageLoading, ErrorNote } from "../components/ui";

type SessionExercise = { name: string; muscle: string; sets: SetRow[] };
type ToastFn = (msg: string, type?: "success" | "info" | "warning") => void;

const REST_SECONDS = 90;
const KCAL_PER_HOUR = 420;

const numberOf = (value: string) => {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// Best completed weight per exercise, from the user's saved history.
function bestWeights(workouts: Workout[]) {
  const best = new Map<string, number>();
  for (const workout of workouts) {
    for (const exercise of workout.exercises) {
      for (const set of exercise.sets) {
        if (!set.done) continue;
        const weight = numberOf(set.weight);
        if (weight > (best.get(exercise.name) ?? 0)) best.set(exercise.name, weight);
      }
    }
  }
  return best;
}

const fmtClock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export default function WorkoutPage({ toast, onUserChange }: { toast: ToastFn; onUserChange: (patch: Partial<User>) => void }) {
  const history = useAsync(() => getDashboard());
  const library = useAsync(() => getExercises());

  const [name, setName] = useState("Strength Workout");
  const [started, setStarted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [expanded, setExpanded] = useState<number | null>(0);
  const [exercises, setExercises] = useState<SessionExercise[]>([]);
  const [selectedLibrary, setSelectedLibrary] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [rest, setRest] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!started) return;
    const timer = setInterval(() => setElapsed(seconds => seconds + 1), 1000);
    return () => clearInterval(timer);
  }, [started]);

  useEffect(() => {
    if (rest === null) return;
    if (rest <= 0) {
      setRest(null);
      return;
    }
    const timer = setTimeout(() => setRest(value => (value === null ? null : value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [rest]);

  const bests = useMemo(() => bestWeights(history.data?.workouts ?? []), [history.data]);
  const lastWorkout = history.data?.workouts[0];
  const allSets = exercises.flatMap(exercise => exercise.sets);
  const total = allSets.length;
  const done = allSets.filter(set => set.done).length;
  const kcalNow = Math.round((elapsed / 3600) * KCAL_PER_HOUR);

  const isLivePR = (exercise: SessionExercise) => {
    const best = bests.get(exercise.name);
    return best !== undefined && exercise.sets.some(set => set.done && numberOf(set.weight) > best);
  };

  const updateExercise = (index: number, updater: (exercise: SessionExercise) => SessionExercise) =>
    setExercises(current => current.map((exercise, i) => (i === index ? updater(exercise) : exercise)));

  const toggleSet = (ei: number, si: number) => {
    const wasDone = exercises[ei]?.sets[si]?.done;
    updateExercise(ei, exercise => ({
      ...exercise,
      sets: exercise.sets.map((set, i) => (i === si ? { ...set, done: !set.done } : set)),
    }));
    if (!wasDone) {
      setRest(REST_SECONDS);
      toast(`Set complete! Rest ${REST_SECONDS} seconds`);
    }
  };

  const updateSet = (ei: number, si: number, field: "weight" | "reps", value: string) =>
    updateExercise(ei, exercise => ({
      ...exercise,
      sets: exercise.sets.map((set, i) => (i === si ? { ...set, [field]: value } : set)),
    }));

  const addSet = (ei: number) =>
    updateExercise(ei, exercise => ({
      ...exercise,
      sets: [...exercise.sets, { ...(exercise.sets.at(-1) ?? { weight: "", reps: "10" }), done: false }],
    }));

  const addExercise = (exercise: Pick<Exercise, "name" | "muscle">) => {
    if (exercises.some(item => item.name.toLowerCase() === exercise.name.toLowerCase())) {
      toast("That exercise is already in this workout", "info");
      return;
    }
    const suggested = bests.get(exercise.name);
    const sets: SetRow[] = Array.from({ length: 3 }, () => ({
      weight: suggested ? String(suggested) : "",
      reps: "10",
      done: false,
    }));
    setExercises(current => [...current, { name: exercise.name, muscle: exercise.muscle, sets }]);
    setExpanded(exercises.length);
  };

  const loadLastWorkout = () => {
    if (!lastWorkout) return;
    setExercises(lastWorkout.exercises.map(exercise => ({
      name: exercise.name,
      muscle: exercise.muscle,
      sets: exercise.sets.map(set => ({ ...set, done: false })),
    })));
    setName(lastWorkout.name);
    setExpanded(0);
    toast(`Loaded "${lastWorkout.name}" — adjust the weights and go`);
  };

  const createCustom = async (input: Omit<Exercise, "id">) => {
    try {
      const created = await createExercise(input);
      library.setData(current => (current ? [...current, created] : [created]));
      addExercise(created);
      setShowForm(false);
      toast(`${created.name} added to the exercise library`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not add exercise", "warning");
    }
  };

  const finish = async () => {
    if (done === 0) {
      toast("Complete at least one set before finishing", "warning");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const result = await saveWorkout({
        name: name.trim() || "Workout",
        duration: Math.max(1, Math.round(elapsed / 60)),
        calories: Math.max(done * 4, kcalNow),
        exercises: exercises.map(exercise => ({ name: exercise.name, muscle: exercise.muscle, sets: exercise.sets })),
      });
      onUserChange({ points: result.points, level: result.level, streak: result.streak });
      toast(
        result.prs.length
          ? `Workout saved · +${result.pointsEarned} XP · New PR: ${result.prs.join(", ")}`
          : `Workout saved · +${result.pointsEarned} XP`,
      );
      setStarted(false);
      setElapsed(0);
      setExercises([]);
      setRest(null);
      setExpanded(0);
      await history.reload();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save workout.");
    } finally {
      setSaving(false);
    }
  };

  if (history.loading && !history.data) return <PageLoading label="Loading your workout data…" />;

  const available = (library.data ?? []).filter(
    item => !exercises.some(current => current.name.toLowerCase() === item.name.toLowerCase()),
  );

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 260 }}>
          <input
            className="input"
            aria-label="Workout name"
            value={name}
            onChange={event => setName(event.target.value)}
            maxLength={80}
            style={{ fontSize: 26, fontWeight: 900, height: 48, fontFamily: "Barlow Condensed, sans-serif", maxWidth: 420 }}
          />
          <p style={{ color: "var(--text-3)", marginTop: 6, fontSize: 13 }}>
            {exercises.length
              ? `${exercises.length} exercise${exercises.length === 1 ? "" : "s"} · ${total} sets`
              : "Add exercises to build this session"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {rest !== null && (
            <div style={{ background: "var(--orange-bg)", border: "1px solid rgba(255,154,60,0.25)", borderRadius: 10, padding: "9px 16px", display: "flex", alignItems: "center", gap: 10 }}>
              <I n="timer" s={15} c="var(--orange)" />
              <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 18, fontWeight: 600, color: "var(--orange)" }}>{fmtClock(rest)}</span>
              <span style={{ fontSize: 11, color: "var(--text-3)" }}>rest</span>
            </div>
          )}
          <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, padding: "9px 18px", display: "flex", alignItems: "center", gap: 10 }}>
            {started && <div className="pulse-anim" style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--accent)", flexShrink: 0 }} />}
            <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 22, fontWeight: 600, color: "var(--text)" }}>{fmtClock(elapsed)}</span>
          </div>
          {!started ? (
            <button className="btn-primary" onClick={() => { setStarted(true); toast("Workout started! Let's go 💪"); }}>
              <I n="zap" s={15} c="#060608" /> Start
            </button>
          ) : (
            <button className="btn-danger" disabled={saving} onClick={finish}>
              <I n="check" s={14} c="var(--red)" /> {saving ? "Saving…" : "Finish"}
            </button>
          )}
        </div>
      </div>

      {saveError && <ErrorNote message={saveError} />}
      {history.error && <ErrorNote message={`Could not load history: ${history.error}`} />}

      {exercises.length > 0 && (
        <div className="card" style={{ padding: "16px 20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <span style={{ fontSize: 12.5, color: "var(--text-2)" }}>{done} of {total} sets</span>
              <span style={{ fontSize: 12, color: "var(--text-3)" }}>~{kcalNow} kcal burned</span>
            </div>
            <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 800, color: "var(--accent)" }}>
              {total ? Math.round((done / total) * 100) : 0}%
            </span>
          </div>
          <ProgBar val={done} max={Math.max(1, total)} h={8} />
        </div>
      )}

      {exercises.length === 0 && (
        <EmptyState
          title="No exercises yet"
          text={lastWorkout
            ? `Reuse your last session ("${lastWorkout.name}") or pick exercises from the library below.`
            : "Pick exercises from the library below. Your personal bests will pre-fill the weights."}
          actionLabel={lastWorkout ? `Load "${lastWorkout.name}"` : undefined}
          onAction={loadLastWorkout}
        />
      )}

      {/* Exercise cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {exercises.map((exercise, ei) => {
          const exDone = exercise.sets.filter(set => set.done).length;
          const allDone = exDone === exercise.sets.length && exercise.sets.length > 0;
          const open = expanded === ei;
          const best = bests.get(exercise.name);
          return (
            <div key={`${exercise.name}-${ei}`} className={`exercise-card ${allDone ? "done" : ""}`}>
              <div onClick={() => setExpanded(open ? null : ei)} style={{ display: "flex", alignItems: "center", gap: 13, padding: "14px 18px", cursor: "pointer" }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 9, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
                  background: allDone ? "var(--accent-bg-2)" : "var(--card)", border: `1px solid ${allDone ? "rgba(184,242,40,0.3)" : "var(--border)"}`,
                  fontFamily: "Barlow Condensed, sans-serif", fontWeight: 800, fontSize: 15, color: allDone ? "var(--accent)" : "var(--text-3)",
                }}>
                  {allDone ? <I n="check" s={17} c="var(--accent)" /> : ei + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{exercise.name}</span>
                    {isLivePR(exercise) && <span className="pr-badge">PR Alert</span>}
                  </div>
                  <span style={{ fontSize: 11, color: "var(--text-3)" }}>{exercise.muscle}</span>
                </div>
                <div style={{ textAlign: "right", marginRight: 10 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)", fontFamily: "JetBrains Mono, monospace" }}>{exDone}/{exercise.sets.length} sets</div>
                  <div style={{ fontSize: 10.5, color: "var(--text-3)", marginTop: 1 }}>Best: {best ? `${best} kg` : "—"}</div>
                </div>
                <I n={open ? "chevD" : "chevR"} s={15} c="var(--text-3)" />
              </div>

              {open && (
                <div style={{ borderTop: "1px solid var(--border)", padding: "14px 18px", background: "var(--bg-3)" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "30px 1fr 1fr 80px 36px", gap: 8, marginBottom: 8, padding: "0 2px" }}>
                    {["SET", "WEIGHT (KG)", "REPS", "VOLUME", ""].map((heading, hi) => (
                      <span key={hi} style={{ fontSize: 9.5, color: "var(--text-4)", fontWeight: 600, letterSpacing: "0.1em", textAlign: hi === 0 ? "center" : "left" }}>{heading}</span>
                    ))}
                  </div>
                  {exercise.sets.map((set, si) => {
                    const volume = numberOf(set.weight) * numberOf(set.reps);
                    return (
                      <div key={si} style={{ display: "grid", gridTemplateColumns: "30px 1fr 1fr 80px 36px", gap: 8, marginBottom: 6, alignItems: "center" }}>
                        <span style={{ textAlign: "center", fontFamily: "JetBrains Mono, monospace", fontSize: 12, color: set.done ? "var(--accent)" : "var(--text-3)", fontWeight: 600 }}>{si + 1}</span>
                        <input className="input" inputMode="decimal" aria-label="Weight in kg" style={{ height: 34, padding: "0 10px", borderColor: set.done ? "rgba(184,242,40,0.3)" : undefined }}
                          value={set.weight} placeholder="0" onChange={event => updateSet(ei, si, "weight", event.target.value)} />
                        <input className="input" inputMode="numeric" aria-label="Reps" style={{ height: 34, padding: "0 10px", borderColor: set.done ? "rgba(184,242,40,0.3)" : undefined }}
                          value={set.reps} placeholder="0" onChange={event => updateSet(ei, si, "reps", event.target.value)} />
                        <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11.5, color: "var(--text-3)", paddingLeft: 8 }}>{volume ? `${Math.round(volume)} kg` : "—"}</span>
                        <button onClick={() => toggleSet(ei, si)} aria-label={set.done ? "Mark set incomplete" : "Mark set complete"} style={{
                          width: 34, height: 34, borderRadius: 7, border: `1.5px solid ${set.done ? "var(--accent)" : "var(--border-3)"}`,
                          background: set.done ? "var(--accent-bg-2)" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          {set.done && <I n="check" s={14} c="var(--accent)" />}
                        </button>
                      </div>
                    );
                  })}
                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <button className="btn-ghost" style={{ fontSize: 12, padding: "6px 13px" }} onClick={() => addSet(ei)}>
                      <I n="plus" s={13} /> Add Set
                    </button>
                    <button className="btn-ghost" style={{ fontSize: 12, padding: "6px 13px" }} onClick={() => { setRest(REST_SECONDS); toast("Rest timer started"); }}>
                      <I n="timer" s={13} /> Rest {REST_SECONDS}s
                    </button>
                    <button className="btn-ghost" style={{ fontSize: 12, padding: "6px 13px", marginLeft: "auto" }}
                      onClick={() => setExercises(current => current.filter((_, i) => i !== ei))}>
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add exercises */}
      <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
          <label style={{ flex: 1, minWidth: 240, fontSize: 11, color: "var(--text-3)", display: "flex", flexDirection: "column", gap: 6 }}>
            Add from exercise library
            <select className="select" value={selectedLibrary} onChange={event => setSelectedLibrary(event.target.value)}>
              <option value="">Choose an exercise…</option>
              {available.map(item => (
                <option key={item.id} value={item.id}>{item.name} · {item.muscle}</option>
              ))}
            </select>
          </label>
          <button className="btn-primary" disabled={!selectedLibrary} onClick={() => {
            const picked = library.data?.find(item => item.id === selectedLibrary);
            if (picked) addExercise(picked);
            setSelectedLibrary("");
          }}>
            Add Selected
          </button>
          <button className="btn-ghost" onClick={() => setShowForm(value => !value)}>
            <I n="plus" s={15} /> {showForm ? "Close" : "New exercise"}
          </button>
          {lastWorkout && exercises.length > 0 && (
            <button className="btn-ghost" onClick={loadLastWorkout}>Replace with last workout</button>
          )}
        </div>
        {showForm && <ExerciseForm onSave={createCustom} onCancel={() => setShowForm(false)} />}
      </div>
    </div>
  );
}
