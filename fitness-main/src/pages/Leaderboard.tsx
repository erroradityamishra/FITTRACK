import { useState } from "react";
import { getLeaderboard, type LeaderboardData, type LeaderboardRow } from "../api";
import { useAsync } from "../hooks/useAsync";
import { Avatar, I, PageLoading, EmptyState, ErrorNote } from "../components/ui";
import { formatDay } from "../lib/format";

const PERIOD_LABELS: Record<LeaderboardData["period"], string> = { weekly: "Weekly", monthly: "Monthly", alltime: "All Time" };

export default function Leaderboard({ onNavigate }: { onNavigate: (page: string) => void }) {
  const [period, setPeriod] = useState<LeaderboardData["period"]>("weekly");
  const { data, error, loading, reload } = useAsync(() => getLeaderboard(period), [period]);
  const changePeriod = (next: LeaderboardData["period"]) => setPeriod(next);

  if (loading && !data) return <PageLoading label="Loading leaderboard…" />;
  if (!data) return <EmptyState title="Could not load the leaderboard" text={error ?? undefined} actionLabel="Try again" onAction={reload} />;

  const { entries, me } = data;
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  const unit = (row: LeaderboardRow) => (period === "alltime" ? `${row.score.toLocaleString()} XP` : `${row.score} pts · ${row.sessions} sessions`);
  const neighbours = me ? entries.filter(row => Math.abs(row.rank - me.rank) === 1) : [];
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean) as LeaderboardRow[];
  const medal = (rank: number) => (rank === 1 ? "👑" : rank === 2 ? "🥈" : "🥉");

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 34, fontWeight: 900, color: "var(--text)", lineHeight: 1 }}>Leaderboard</h1>
          <p style={{ color: "var(--text-3)", marginTop: 5, fontSize: 14 }}>
            {period === "alltime" ? "Ranked by total XP" : `${PERIOD_LABELS[period]} · ${data.from ? `${formatDay(data.from)} – ${formatDay(data.to)}` : ""} · ranked by sessions`}
          </p>
        </div>
        <div style={{ display: "flex", gap: 20, alignItems: "flex-end" }}>
          {[
            { l: "Your Rank", v: me ? `#${me.rank}` : "—", c: "var(--accent)" },
            { l: "Score", v: me ? (period === "alltime" ? me.score.toLocaleString() : `${me.score}`) : "—", c: undefined },
            { l: "Streak", v: me ? `${me.streak}d 🔥` : "—", c: undefined },
          ].map(stat => (
            <div key={stat.l} style={{ textAlign: "right" }}>
              <div style={{ fontSize: 10.5, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em" }}>{stat.l}</div>
              <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 22, fontWeight: 800, color: stat.c || "var(--text)", lineHeight: 1.2 }}>{stat.v}</div>
            </div>
          ))}
        </div>
      </div>

      {error && <ErrorNote message={error} />}
      {data.hiddenFromBoard && (
        <div className="card" style={{ padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
          <I n="shield" s={16} c="var(--text-3)" />
          <span style={{ fontSize: 12.5, color: "var(--text-2)", flex: 1 }}>You are hidden from the leaderboard.</span>
          <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => onNavigate("settings")}>Change in Settings</button>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div className="tab-bar">
          {(Object.keys(PERIOD_LABELS) as LeaderboardData["period"][]).map(key => (
            <button key={key} className={`tab ${period === key ? "active" : ""}`} onClick={() => changePeriod(key)}>{PERIOD_LABELS[key]}</button>
          ))}
        </div>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title="No one is ranked yet"
          text={period === "alltime"
            ? "Earn XP by completing workouts. Everyone who has opted in will appear here."
            : "No workouts in this period yet. Finish a session to get on the board."}
          actionLabel="Go to Workout"
          onAction={() => onNavigate("workout")}
        />
      ) : (
        <>
          {/* Podium */}
          {top3.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${podiumOrder.length}, 1fr)`, gap: 12 }}>
              {podiumOrder.map(row => {
                const isGold = row.rank === 1;
                return (
                  <div key={row.id} className="card" style={{ padding: "26px 20px 22px", textAlign: "center", position: "relative", overflow: "hidden", borderColor: isGold ? "rgba(184,242,40,0.25)" : undefined }}>
                    <div style={{ fontSize: 30, marginBottom: 10 }}>{medal(row.rank)}</div>
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
                      <Avatar init={row.initials} size={isGold ? 96 : 84} ring={isGold || row.isMe} />
                    </div>
                    <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 17, fontWeight: 700, color: "var(--text)" }}>
                      {row.name} {row.isMe && <span style={{ fontSize: 11, color: "var(--accent)" }}>(you)</span>}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 14 }}>Lv.{row.level}{row.username ? ` · @${row.username}` : ""}</div>
                    <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 22, fontWeight: 900, color: isGold ? "var(--accent)" : "var(--text)" }}>{unit(row)}</div>
                  </div>
                );
              })}
            </div>
          )}

          {rest.length > 0 && (
            <div className="card" style={{ overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "46px 1fr 80px 120px 90px 80px", gap: 12, padding: "10px 18px", borderBottom: "1px solid var(--border)" }}>
                {["Rank", "Athlete", "Level", period === "alltime" ? "XP" : "Score", "Calories", "Streak"].map(heading => (
                  <span key={heading} style={{ fontSize: 9.5, fontWeight: 600, color: "var(--text-4)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{heading}</span>
                ))}
              </div>
              {rest.map((row, i) => (
                <div key={row.id} className={`lb-row ${row.isMe ? "me" : ""}`}
                  style={{ gridTemplateColumns: "46px 1fr 80px 120px 90px 80px", borderBottom: i < rest.length - 1 ? "1px solid var(--border)" : "none" }}>
                  <div style={{ textAlign: "center", fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 800, color: row.isMe ? "var(--accent)" : "var(--text-3)" }}>{row.rank}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                    <Avatar init={row.initials} size={36} ring={row.isMe} />
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: row.isMe ? "var(--accent)" : "var(--text)" }}>{row.name}{row.isMe && <span style={{ fontSize: 10, marginLeft: 8, color: "var(--accent)" }}>YOU</span>}</div>
                      {row.username && <div style={{ fontSize: 11, color: "var(--text-3)" }}>@{row.username}</div>}
                    </div>
                  </div>
                  <div><span className="badge badge-purple" style={{ fontSize: 10.5 }}>Lv.{row.level}</span></div>
                  <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 16, fontWeight: 800, color: row.isMe ? "var(--accent)" : "var(--text)" }}>
                    {period === "alltime" ? row.score.toLocaleString() : `${row.score} pts`}
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--text-2)", fontFamily: "JetBrains Mono, monospace" }}>{row.calories ? `${(row.calories / 1000).toFixed(1)}k` : "—"}</div>
                  <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>🔥 {row.streak}d</div>
                </div>
              ))}
            </div>
          )}

          {me && neighbours.length > 0 && (
            <div>
              <h3 style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 700, color: "var(--text)", marginBottom: 14 }}>Your competition</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {neighbours.map(row => (
                  <div key={row.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 18px", background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-xs)" }}>
                    <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 18, fontWeight: 900, color: "var(--text-3)", width: 30 }}>#{row.rank}</div>
                    <Avatar init={row.initials} size={40} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{row.name}</div>
                      <div style={{ fontSize: 11, color: "var(--text-3)" }}>Level {row.level}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 800, color: "var(--text)" }}>{unit(row)}</div>
                      <div style={{ fontSize: 11, marginTop: 2, color: row.rank < me.rank ? "var(--red)" : "var(--accent)" }}>
                        {row.rank < me.rank ? `${(row.score - me.score).toLocaleString()} ahead` : `${(me.score - row.score).toLocaleString()} behind`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
