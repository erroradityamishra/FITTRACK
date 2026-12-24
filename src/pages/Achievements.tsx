import { useMemo, useState } from "react";
import { getAchievements } from "../api";
import { useAsync } from "../hooks/useAsync";
import { I, CircProg, PageLoading, EmptyState, ProgBar } from "../components/ui";

export default function Achievements() {
  const [category, setCategory] = useState("all");
  const { data, error, loading, reload } = useAsync(() => getAchievements());

  const categories = useMemo(
    () => ["all", ...Array.from(new Set((data?.badges ?? []).map(badge => badge.category)))],
    [data],
  );

  if (loading && !data) return <PageLoading label="Loading achievements…" />;
  if (!data) return <EmptyState title="Could not load achievements" text={error ?? undefined} actionLabel="Try again" onAction={reload} />;

  const badges = data.badges.filter(badge => category === "all" || badge.category === category);

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 34, fontWeight: 900, color: "var(--text)", lineHeight: 1 }}>Achievements</h1>
          <p style={{ color: "var(--text-3)", marginTop: 5, fontSize: 14 }}>
            {data.earned} of {data.total} unlocked · {data.total - data.earned > 0 ? "Keep grinding for the rest" : "Every badge unlocked. Legend."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 30, fontWeight: 900, color: "var(--accent)", lineHeight: 1 }}>{data.earned}</div>
            <div style={{ fontSize: 11, color: "var(--text-3)" }}>Unlocked</div>
          </div>
          <CircProg val={data.earned} max={Math.max(1, data.total)} size={72} sw={6}>
            <span style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 800, color: "var(--accent)" }}>
              {Math.round((data.earned / Math.max(1, data.total)) * 100)}%
            </span>
          </CircProg>
        </div>
      </div>

      {error && <div style={{ color: "var(--red)", fontSize: 12.5 }}>{error}</div>}

      <div className="tab-bar" style={{ flexWrap: "wrap" }}>
        {categories.map(item => (
          <button key={item} className={`tab ${category === item ? "active" : ""}`} onClick={() => setCategory(item)}>
            {item === "all" ? "All" : item}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }} className="three-col">
        {badges.map(badge => (
          <div key={badge.id} className={`achievement ${badge.earned ? "earned" : "locked"}`}>
            <div className="achievement-icon" style={{ background: badge.earned ? `color-mix(in srgb, ${badge.color} 14%, transparent)` : "var(--card-3)" }}>
              {badge.earned ? <span style={{ fontSize: 20 }}>{badge.icon}</span> : <I n="lock" s={16} c="var(--text-4)" />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 2 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{badge.label}</span>
                <span className="badge badge-gray" style={{ fontSize: 9, padding: "1px 5px" }}>{badge.category}</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{badge.desc}</div>
              {!badge.earned && (
                <div style={{ marginTop: 6 }}>
                  <ProgBar val={badge.progress} max={Math.max(1, badge.target)} h={3} />
                  <div style={{ fontSize: 10, color: "var(--text-4)", marginTop: 3, fontFamily: "JetBrains Mono, monospace" }}>
                    {Math.round(badge.progress).toLocaleString()} / {badge.target.toLocaleString()}
                  </div>
                </div>
              )}
            </div>
            {badge.earned && <div style={{ width: 8, height: 8, borderRadius: "50%", background: badge.color, flexShrink: 0, boxShadow: `0 0 8px ${badge.color}` }} />}
          </div>
        ))}
      </div>
    </div>
  );
}
