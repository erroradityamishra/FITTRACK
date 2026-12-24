import { useState, type FormEvent } from "react";
import type { Exercise } from "../api";

export default function ExerciseForm({ onSave, onCancel }: {
  onSave: (exercise: Omit<Exercise, "id">) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<Omit<Exercise, "id">>({
    name: "", muscle: "Chest", type: "Compound", eq: "Barbell", diff: "Beginner",
  });
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onSave({ ...form, name: form.name.trim() });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card" onSubmit={submit} style={{ padding: 18, display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 10, alignItems: "end" }}>
      <label style={{ fontSize: 11, color: "var(--text-3)" }}>Exercise name
        <input className="input" required value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} placeholder="e.g. Chest Fly" />
      </label>
      <label style={{ fontSize: 11, color: "var(--text-3)" }}>Muscle
        <select className="select" value={form.muscle} onChange={event => setForm(current => ({ ...current, muscle: event.target.value }))}>
          {["Chest", "Back", "Legs", "Shoulders", "Biceps", "Triceps", "Hamstrings", "Full Body", "Calves", "Core"].map(option => <option key={option}>{option}</option>)}
        </select>
      </label>
      <label style={{ fontSize: 11, color: "var(--text-3)" }}>Type
        <select className="select" value={form.type} onChange={event => setForm(current => ({ ...current, type: event.target.value }))}>
          <option>Compound</option><option>Isolation</option>
        </select>
      </label>
      <label style={{ fontSize: 11, color: "var(--text-3)" }}>Equipment
        <input className="input" value={form.eq} onChange={event => setForm(current => ({ ...current, eq: event.target.value }))} placeholder="Barbell, cable…" />
      </label>
      <label style={{ fontSize: 11, color: "var(--text-3)" }}>Difficulty
        <select className="select" value={form.diff} onChange={event => setForm(current => ({ ...current, diff: event.target.value }))}>
          <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
        </select>
      </label>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save Exercise"}</button>
        <button className="btn-ghost" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
