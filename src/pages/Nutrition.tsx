import { useState, type FormEvent } from "react";
import { addFood, addWater, deleteFood, getNutrition, getNutritionHistory, localDay, ApiError } from "../api";
import { useAsync } from "../hooks/useAsync";
import { I, ProgBar, CircProg, DonutChart, LineChart, SectionHeader, PageLoading, EmptyState, InlineEmpty, ErrorNote } from "../components/ui";
import { formatDay } from "../lib/format";

const MEALS = ["Breakfast", "Lunch", "Pre-workout", "Dinner", "Snack"] as const;
const MEAL_TABS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "Breakfast", label: "Breakfast" },
  { key: "Lunch", label: "Lunch" },
  { key: "Pre-workout", label: "Pre-WO" },
  { key: "Dinner", label: "Dinner" },
  { key: "Snack", label: "Snack" },
];
const GLASS_ML = 250;

const emptyForm = { name: "", meal: "Breakfast", calories: "", protein: "", carbs: "", fat: "" };

export default function Nutrition({ toast }: { toast: (msg: string, type?: "success" | "info" | "warning") => void }) {
  const [mealTab, setMealTab] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const today = localDay();

  const { data, error, loading, reload } = useAsync(async () => {
    const [day, history] = await Promise.all([getNutrition(today), getNutritionHistory(7, today)]);
    return { day, history };
  });

  if (loading && !data) return <PageLoading label="Loading your nutrition log…" />;
  if (!data) return <EmptyState title="Could not load nutrition" text={error ?? undefined} actionLabel="Try again" onAction={reload} />;

  const { day, history } = data;
  const { totals, goals, entries, water } = day;
  const visible = mealTab === "all" ? entries : entries.filter(entry => entry.meal === mealTab);
  const loggedDays = history.filter(item => item.calories > 0);
  const weekAverage = loggedDays.length
    ? Math.round(loggedDays.reduce((sum, item) => sum + item.calories, 0) / loggedDays.length)
    : 0;
  const glassTarget = Math.max(1, Math.round(water.targetMl / GLASS_ML));
  const glassesFilled = Math.floor(water.amountMl / GLASS_ML);

  const submitFood = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      await addFood({
        name: form.name.trim(),
        meal: form.meal,
        calories: Number(form.calories) || 0,
        protein: Number(form.protein) || 0,
        carbs: Number(form.carbs) || 0,
        fat: Number(form.fat) || 0,
      });
      setForm(emptyForm);
      setShowForm(false);
      toast("Food logged");
      await reload();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Could not log this food.");
    } finally {
      setBusy(false);
    }
  };

  const removeFood = async (id: string) => {
    try {
      await deleteFood(id);
      toast("Entry removed", "info");
      await reload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not remove entry", "warning");
    }
  };

  const changeWater = async (amountMl: number) => {
    try {
      await addWater(amountMl, today);
      await reload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update water", "warning");
    }
  };

  const macros = [
    { key: "protein" as const, label: "Protein", color: "var(--blue)", unit: "g" },
    { key: "carbs" as const, label: "Carbs", color: "var(--accent)", unit: "g" },
    { key: "fat" as const, label: "Fat", color: "var(--orange)", unit: "g" },
  ];

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div>
        <h1 style={{ fontSize: 34, fontWeight: 900, color: "var(--text)", lineHeight: 1 }}>Nutrition</h1>
        <p style={{ color: "var(--text-3)", marginTop: 5, fontSize: 14 }}>
          {formatDay(today, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} · {entries.length} item{entries.length === 1 ? "" : "s"} logged
        </p>
      </div>

      {error && <ErrorNote message={error} />}

      {/* Macro summary */}
      <div className="stat-grid-4" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12 }}>
        <div className="card-accent" style={{ padding: "18px 20px" }}>
          <div style={{ fontSize: 10.5, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>Calories</div>
          <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 28, fontWeight: 900, color: "var(--accent)", lineHeight: 1 }}>{totals.calories.toLocaleString()}</div>
          <div style={{ fontSize: 11, color: "var(--text-3)", margin: "5px 0 8px" }}>of {goals.calories.toLocaleString()} kcal</div>
          <ProgBar val={totals.calories} max={Math.max(1, goals.calories)} h={6} />
          <div style={{ fontSize: 10.5, color: "var(--text-3)", marginTop: 5 }}>
            {totals.calories <= goals.calories
              ? `${(goals.calories - totals.calories).toLocaleString()} kcal remaining`
              : `${(totals.calories - goals.calories).toLocaleString()} kcal over target`}
          </div>
        </div>
        {macros.map(macro => {
          const value = totals[macro.key];
          const target = goals[macro.key];
          return (
            <div key={macro.key} className="card" style={{ padding: "18px 20px" }}>
              <div style={{ fontSize: 10.5, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>{macro.label}</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 28, fontWeight: 900, color: macro.color, lineHeight: 1 }}>
                {Math.round(value)}<span style={{ fontSize: 14, fontWeight: 600 }}>{macro.unit}</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-3)", margin: "5px 0 8px" }}>of {target}{macro.unit}</div>
              <ProgBar val={value} max={Math.max(1, target)} h={6} color={macro.color} />
              <div style={{ fontSize: 10.5, color: "var(--text-3)", marginTop: 5 }}>{Math.round((value / Math.max(1, target)) * 100)}% of goal</div>
            </div>
          );
        })}
      </div>

      <div className="two-col" style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 16 }}>
        {/* Food log */}
        <div className="card" style={{ padding: "22px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <SectionHeader title="Food Log" sub={formatDay(today, { month: "long", day: "numeric", year: "numeric" })} />
            <button className="btn-primary" style={{ padding: "8px 14px", fontSize: 12 }} onClick={() => setShowForm(value => !value)}>
              <I n="plus" s={13} c="#060608" /> {showForm ? "Close" : "Add Food"}
            </button>
          </div>

          {showForm && (
            <form onSubmit={submitFood} className="card-inset" style={{ padding: 14, marginBottom: 16, display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10 }}>
              {formError && <div style={{ gridColumn: "1 / -1" }}><ErrorNote message={formError} /></div>}
              <label style={{ fontSize: 11, color: "var(--text-3)", display: "flex", flexDirection: "column", gap: 4 }}>
                Food name
                <input className="input" required maxLength={100} value={form.name} placeholder="e.g. Chicken and rice" onChange={e => setForm({ ...form, name: e.target.value })} />
              </label>
              <label style={{ fontSize: 11, color: "var(--text-3)", display: "flex", flexDirection: "column", gap: 4 }}>
                Meal
                <select className="select" value={form.meal} onChange={e => setForm({ ...form, meal: e.target.value })}>
                  {MEALS.map(meal => <option key={meal} value={meal}>{meal}</option>)}
                </select>
              </label>
              {([["calories", "Calories (kcal)"], ["protein", "Protein (g)"], ["carbs", "Carbs (g)"], ["fat", "Fat (g)"]] as const).map(([key, label]) => (
                <label key={key} style={{ fontSize: 11, color: "var(--text-3)", display: "flex", flexDirection: "column", gap: 4 }}>
                  {label}
                  <input className="input" type="number" min="0" step="0.1" required={key === "calories"} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} />
                </label>
              ))}
              <div style={{ gridColumn: "1 / -1", display: "flex", gap: 8 }}>
                <button className="btn-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Log Food"}</button>
                <button className="btn-ghost" type="button" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          )}

          <div className="tab-bar" style={{ marginBottom: 16, flexWrap: "wrap" }}>
            {MEAL_TABS.map(tab => (
              <button key={tab.key} className={`tab ${mealTab === tab.key ? "active" : ""}`} onClick={() => setMealTab(tab.key)}>{tab.label}</button>
            ))}
          </div>

          {entries.length === 0 && (
            <InlineEmpty text="Nothing logged today. Tap Add Food to record your first meal." />
          )}

          {(mealTab === "all" ? MEALS : [mealTab as (typeof MEALS)[number]]).map(meal => {
            const items = visible.filter(entry => entry.meal === meal);
            if (!items.length) return null;
            const mealCalories = items.reduce((sum, item) => sum + item.calories, 0);
            const mealProtein = items.reduce((sum, item) => sum + item.protein, 0);
            return (
              <div key={meal} style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{meal}</div>
                  <div style={{ fontSize: 11, color: "var(--text-3)", fontFamily: "JetBrains Mono, monospace" }}>{Math.round(mealCalories)} kcal · {Math.round(mealProtein)}g protein</div>
                </div>
                {items.map((food, fi) => (
                  <div key={food.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderBottom: fi < items.length - 1 ? "1px solid var(--border)" : "none" }}>
                    <div style={{ width: 34, height: 34, borderRadius: 8, background: "var(--blue-bg)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <I n="apple" s={15} c="var(--blue)" />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {food.name}{food.time && <span style={{ color: "var(--text-4)", fontSize: 11, marginLeft: 8 }}>{food.time}</span>}
                      </div>
                      <div style={{ display: "flex", gap: 10, marginTop: 2 }}>
                        <span style={{ fontSize: 10.5, color: "var(--blue)" }}>{Math.round(food.protein)}g P</span>
                        <span style={{ fontSize: 10.5, color: "var(--accent)" }}>{Math.round(food.carbs)}g C</span>
                        <span style={{ fontSize: 10.5, color: "var(--orange)" }}>{Math.round(food.fat)}g F</span>
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", fontFamily: "JetBrains Mono, monospace" }}>{Math.round(food.calories)}</div>
                      <div style={{ fontSize: 10, color: "var(--text-3)" }}>kcal</div>
                    </div>
                    <button className="btn-icon" style={{ width: 28, height: 28 }} aria-label={`Remove ${food.name}`} onClick={() => removeFood(food.id)}>
                      <I n="x" s={12} />
                    </button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {/* Right sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="card" style={{ padding: 20 }}>
            <SectionHeader title="Macro Split" sub="Share of calories today" />
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 14, marginTop: 10 }}>
              <DonutChart segs={[
                { label: "Protein", v: totals.protein * 4, color: "var(--blue)" },
                { label: "Carbs", v: totals.carbs * 4, color: "var(--accent)" },
                { label: "Fat", v: totals.fat * 9, color: "var(--orange)" },
              ]} size={120} />
              <div style={{ flex: 1 }}>
                {macros.map(macro => (
                  <div key={macro.key} style={{ marginBottom: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 4 }}>
                      <span style={{ color: "var(--text-2)" }}>{macro.label}</span>
                      <span style={{ color: macro.color, fontWeight: 600 }}>{Math.round(totals[macro.key])}g</span>
                    </div>
                    <ProgBar val={totals[macro.key]} max={Math.max(1, goals[macro.key])} h={5} color={macro.color} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <SectionHeader title="Last 7 Days" sub={`vs. ${goals.calories.toLocaleString()} kcal goal`} />
            {loggedDays.length >= 2 ? (
              <div style={{ marginTop: 10 }}>
                <LineChart data={history.map(item => item.calories)} labels={history.map(item => item.label)} h={100} color="var(--accent)" />
              </div>
            ) : (
              <InlineEmpty text="Log food on at least two days to see your weekly calories." />
            )}
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10 }}>
              <span style={{ fontSize: 11, color: "var(--text-3)" }}>Average on logged days</span>
              <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 12, fontWeight: 600, color: "var(--text)" }}>
                {weekAverage ? `${weekAverage.toLocaleString()} kcal` : "—"}
              </span>
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <SectionHeader title="Hydration" sub={`Daily target ${(water.targetMl / 1000).toFixed(1)} L`} />
            <div style={{ display: "flex", alignItems: "center", gap: 14, margin: "12px 0" }}>
              <CircProg val={water.amountMl} max={Math.max(1, water.targetMl)} size={72} sw={7}>
                <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 800, color: "var(--teal)" }}>
                  {(water.amountMl / 1000).toFixed(1)}
                </span>
              </CircProg>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{(water.amountMl / 1000).toFixed(2)} L consumed</div>
                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
                  {water.amountMl >= water.targetMl
                    ? "Daily target reached"
                    : `${((water.targetMl - water.amountMl) / 1000).toFixed(2)} L to go`}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
              {Array.from({ length: glassTarget }).map((_, i) => (
                <div key={i} style={{
                  width: 26, height: 34, borderRadius: 6,
                  background: i < glassesFilled ? "var(--teal-bg)" : "var(--card-3)",
                  border: `1px solid ${i < glassesFilled ? "rgba(45,212,191,0.25)" : "var(--border)"}`,
                  display: "flex", alignItems: "flex-end", justifyContent: "center", padding: "3px 0",
                }}>
                  <I n="drop" s={12} c={i < glassesFilled ? "var(--teal)" : "var(--text-4)"} />
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn-ghost" style={{ flex: 1, justifyContent: "center", fontSize: 12 }} onClick={() => changeWater(GLASS_ML)}>+ 250 ml</button>
              <button className="btn-ghost" style={{ flex: 1, justifyContent: "center", fontSize: 12 }} disabled={water.amountMl === 0} onClick={() => changeWater(-GLASS_ML)}>− 250 ml</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
