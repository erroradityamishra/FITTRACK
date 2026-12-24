import { useMemo, useState } from "react";
import { createExercise, getExercises, type Exercise } from "../api";
import { useAsync } from "../hooks/useAsync";
import ExerciseForm from "../components/ExerciseForm";
import { I, PageLoading, EmptyState, ErrorNote } from "../components/ui";

const MUSCLES = ["all", "Chest", "Back", "Legs", "Shoulders", "Biceps", "Triceps", "Hamstrings", "Full Body", "Calves"];
const DIFF_BADGE: Record<string, string> = { Beginner: "badge-teal", Intermediate: "badge-blue", Advanced: "badge-orange" };

export default function Exercises({ toast }: { toast: (msg: string, type?: "success" | "info" | "warning") => void }) {
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState("all");
  const [type, setType] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const { data, error, loading, reload, setData } = useAsync(() => getExercises());

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data ?? []).filter(item =>
      (muscle === "all" || item.muscle === muscle) &&
      (type === "all" || item.type === type) &&
      (!term || item.name.toLowerCase().includes(term) || item.muscle.toLowerCase().includes(term)),
    );
  }, [data, search, muscle, type]);

  const addExercise = async (exercise: Omit<Exercise, "id">) => {
    try {
      const created = await createExercise(exercise);
      setData(current => (current ? [...current, created] : [created]));
      setShowForm(false);
      toast(`${created.name} added to the library`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not add exercise", "warning");
    }
  };

  if (loading && !data) return <PageLoading label="Loading exercise library…" />;

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div>
        <h1 style={{ fontSize: 34, fontWeight: 900, color: "var(--text)", lineHeight: 1 }}>Exercise Library</h1>
        <p style={{ color: "var(--text-3)", marginTop: 5, fontSize: 14 }}>
          {data?.length ?? 0} exercises · {(data ?? []).filter(item => !item.isDefault).length} custom
        </p>
      </div>

      {error && <ErrorNote message={error} />}

      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "0 0 280px" }}>
          <div style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)" }}><I n="list" s={14} c="var(--text-3)" /></div>
          <input className="input" style={{ paddingLeft: 34 }} placeholder="Search exercises…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="tab-bar">
          {[["all", "All Types"], ["Compound", "Compound"], ["Isolation", "Isolation"]].map(([key, label]) => (
            <button key={key} className={`tab ${type === key ? "active" : ""}`} onClick={() => setType(key)}>{label}</button>
          ))}
        </div>
        <select className="select" value={muscle} onChange={e => setMuscle(e.target.value)} style={{ padding: "8px 12px" }}>
          {MUSCLES.map(item => <option key={item} value={item}>{item === "all" ? "All Muscles" : item}</option>)}
        </select>
        <button className="btn-primary" style={{ marginLeft: "auto" }} onClick={() => setShowForm(value => !value)}>
          <I n="plus" s={14} c="#060608" /> New Exercise
        </button>
      </div>

      {showForm && <ExerciseForm onSave={addExercise} onCancel={() => setShowForm(false)} />}

      <div style={{ fontSize: 12, color: "var(--text-3)" }}>{filtered.length} exercise{filtered.length === 1 ? "" : "s"} found</div>

      {filtered.length === 0 ? (
        <EmptyState title="No matching exercises" text="Try a different search or filter, or create a custom exercise." actionLabel="New Exercise" onAction={() => setShowForm(true)} />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }} className="three-col">
          {filtered.map(ex => (
            <div key={ex.id} className="card" style={{ padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 9, background: "var(--accent-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <I n="dumbbell" s={18} c="var(--accent)" />
                </div>
                <span className={`badge ${DIFF_BADGE[ex.diff] ?? "badge-gray"}`}>{ex.diff}</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 6 }}>{ex.name}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span className="badge badge-gray" style={{ fontSize: 10 }}>{ex.muscle}</span>
                <span className="badge badge-gray" style={{ fontSize: 10 }}>{ex.type}</span>
                <span className="badge badge-gray" style={{ fontSize: 10 }}>{ex.eq}</span>
                {!ex.isDefault && <span className="badge badge-purple" style={{ fontSize: 10 }}>Custom</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
