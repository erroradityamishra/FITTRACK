import { useState, useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";


/* ─────────────────────────────────────────────────────────────────────────────
   ICONS
───────────────────────────────────────────────────────────────────────────── */
export const ICONS: Record<string, string> = {
  home:       "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10",
  dumbbell:   "M6.5 6.5m-2.5 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M17.5 6.5m-2.5 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M2 8.5h4l2 7h8l2-7h4",
  list:       "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01",
  chart:      "M22 12h-4l-3 9L9 3l-3 9H2",
  leaf:       "M17 8C8 10 5.9 16.17 3.82 20.08A2 2 0 0 0 5.62 23c5.79-1 11-3 13-11 2-8-3-9-1.62-4",
  trophy:     "M6 9H4.5a2.5 2.5 0 0 1 0-5H6 M18 9h1.5a2.5 2.5 0 0 0 0-5H18 M4 22h16 M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22 M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22 M18 2H6v7a6 6 0 0 0 12 0V2z",
  bar3:       "M12 20V10 M18 20V4 M6 20v-4",
  star:       "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  user:       "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 3m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
  gear:       "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z",
  bell:       "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9 M13.73 21a2 2 0 0 1-3.46 0",
  flame:      "M12 2c0 0-5.5 6-5.5 10.5a5.5 5.5 0 0 0 11 0C17.5 8 12 2 12 2z",
  check:      "M20 6L9 17l-5-5",
  plus:       "M12 5v14 M5 12h14",
  chevR:      "M9 18l6-6-6-6",
  chevD:      "M6 9l6 6 6-6",
  arrowU:     "M12 19V5 M5 12l7-7 7 7",
  arrowD:     "M12 5v14 M19 12l-7 7-7-7",
  zap:        "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  target:     "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  timer:      "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2",
  weight:     "M12 3m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M4 21h16 M6 21V11a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10 M12 5v4",
  trendUp:    "M23 6l-9.5 9.5-5-5L1 18 M17 6h6v6",
  x:          "M18 6L6 18 M6 6l12 12",
  crown:      "M2 20h20 M5 20V9l7-7 7 7v11",
  medal:      "M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M8.21 13.89L7 23l5-3 5 3-1.21-9.12",
  activity:   "M22 12h-4l-3 9L9 3l-3 9H2",
  edit:       "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7 M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
  lock:       "M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z M7 11V7a5 5 0 0 1 10 0v4",
  shield:     "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  moon:       "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z",
  help:       "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3 M12 17h.01",
  log:        "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8",
  drop:       "M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z",
  apple:      "M12 20.94c1.5 0 4.67-1 6.16-8.06A5 5 0 0 0 17 4a5 5 0 0 0-5 5 5 5 0 0 0-5-5 5 5 0 0 0-1.16 8.88C7.33 19.94 10.5 20.94 12 20.94z",
  users:      "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75 M9 7m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
};

export function I({ n, s = 17, c = "currentColor" }: { n: string; s?: number; c?: string }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, display: "block" }}>
      {ICONS[n]?.split(" M").map((seg, i) => (
        <path key={i} d={i === 0 ? seg : "M" + seg} />
      ))}
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   PRIMITIVES
───────────────────────────────────────────────────────────────────────────── */
export function Avatar({ init, size = 36, ring = false }: { init: string; size?: number; ring?: boolean }) {
  return (
    <div className={`avatar ${ring ? "avatar-ring" : ""}`}
      style={{ width: size, height: size, fontSize: size * 0.36, lineHeight: 1 }}>
      {init}
    </div>
  );
}

export function CircProg({ val, max, size = 88, sw = 7, children }: { val: number; max: number; size?: number; sw?: number; children?: ReactNode }) {
  const r = (size - sw * 2) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(val / max, 1);
  const cx = size / 2;
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={cx} cy={cx} r={r} fill="none" stroke="var(--card-3)" strokeWidth={sw} />
        <circle cx={cx} cy={cx} r={r} fill="none" stroke="var(--accent)" strokeWidth={sw}
          strokeDasharray={`${pct * circ} ${circ}`} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.9s cubic-bezier(0.22,1,0.36,1)" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        {children}
      </div>
    </div>
  );
}

export function ProgBar({ val, max, h = 6, color = "var(--accent)", style: s }: { val: number; max: number; h?: number; color?: string; style?: CSSProperties }) {
  return (
    <div className="progress-track" style={{ height: h, ...s }}>
      <div className="progress-fill" style={{ width: `${Math.min(val / max, 1) * 100}%`, height: h, background: color }} />
    </div>
  );
}

export function SparkBars({ data, color = "var(--accent)", h = 36 }: { data: number[]; color?: string; h?: number }) {
  const mx = Math.max(...data, 1);
  return (
    <div style={{ display: "flex", gap: 2, alignItems: "flex-end", height: h }}>
      {data.map((v, i) => (
        <div key={i} style={{ flex: 1, background: color, borderRadius: 2,
          height: `${Math.max((v / mx) * 100, 4)}%`, opacity: 0.15 + 0.85 * (v / mx) }} />
      ))}
    </div>
  );
}

/* Smooth SVG line + area chart with hover tooltip */
export function LineChart({ data, labels, h = 140, color = "var(--accent)", secondary, secColor = "var(--blue)" }: {
  data: number[]; labels?: string[]; h?: number; color?: string; secondary?: number[]; secColor?: string;
}) {
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const W = 560, pad = { t: 12, r: 12, b: labels ? 26 : 8, l: 38 };
  const iW = W - pad.l - pad.r, iH = h - pad.t - pad.b;
  const all = [...data, ...(secondary || [])];
  const mn = Math.min(...all) * 0.97, mx = Math.max(...all) * 1.02;
  const sx = (i: number) => pad.l + (i / (data.length - 1)) * iW;
  const sy = (v: number) => pad.t + (1 - (v - mn) / (mx - mn)) * iH;
  const smooth = (arr: number[]) => arr.map((v, i, a) => {
    if (i === 0) return `M${sx(i)},${sy(v)}`;
    const prev = a[i - 1], cpX = (sx(i - 1) + sx(i)) / 2;
    return `C${cpX},${sy(prev)} ${cpX},${sy(v)} ${sx(i)},${sy(v)}`;
  }).join(" ");
  const area = (arr: number[]) => `${smooth(arr)} L${sx(arr.length - 1)},${pad.t + iH} L${pad.l},${pad.t + iH}Z`;
  const yVals = [mn, (mn + mx) / 2, mx];
  const gid = "lg" + color.replace(/[^a-z]/gi, "");

  const handleMove = (e: MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current!.getBoundingClientRect();
    const xRel = ((e.clientX - rect.left) / rect.width) * W;
    const closest = Math.round((xRel - pad.l) / (iW / (data.length - 1)));
    const i = Math.max(0, Math.min(data.length - 1, closest));
    setHover({ i, x: sx(i), y: sy(data[i]) });
  };

  return (
    <div style={{ position: "relative", width: "100%", height: h }}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${h}`} style={{ width: "100%", height: "100%", overflow: "visible" }}
        onMouseMove={handleMove} onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={gid + "s"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={secColor} stopOpacity="0.14" />
            <stop offset="100%" stopColor={secColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        {yVals.map((v, i) => (
          <g key={i}>
            <line x1={pad.l} y1={sy(v)} x2={pad.l + iW} y2={sy(v)}
              stroke="var(--border)" strokeWidth={0.6} strokeDasharray="4 4" />
            <text x={pad.l - 7} y={sy(v) + 4} textAnchor="end" fontSize={9} fill="var(--text-3)">{Math.round(v)}</text>
          </g>
        ))}
        {secondary && <>
          <path d={area(secondary)} fill={`url(#${gid}s)`} />
          <path d={smooth(secondary)} fill="none" stroke={secColor} strokeWidth={1.5} opacity={0.7} />
        </>}
        <path d={area(data)} fill={`url(#${gid})`} />
        <path d={smooth(data)} fill="none" stroke={color} strokeWidth={2.2} />
        {labels && labels.map((l, i) => (
          <text key={i} x={sx(i)} y={pad.t + iH + 18} textAnchor="middle" fontSize={9} fill="var(--text-3)">{l}</text>
        ))}
        {hover && (
          <>
            <line x1={sx(hover.i)} y1={pad.t} x2={sx(hover.i)} y2={pad.t + iH}
              stroke="var(--border-3)" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={sx(hover.i)} cy={sy(data[hover.i])} r={5} fill={color} stroke="var(--bg-2)" strokeWidth={2} />
          </>
        )}
      </svg>
      {hover && (
        <div className="chart-tooltip" style={{
          left: `${(sx(hover.i) / W) * 100}%`, top: `${(sy(data[hover.i]) / h) * 100 - 22}%`,
          transform: "translate(-50%, -100%)", marginTop: -8
        }}>
          <div style={{ fontWeight: 700, color: "var(--text)", fontSize: 13 }}>{data[hover.i]}</div>
          {labels && <div style={{ color: "var(--text-3)", fontSize: 11 }}>{labels[hover.i]}</div>}
          {secondary && <div style={{ color: secColor, fontSize: 11 }}>Secondary: {secondary[hover.i]}</div>}
        </div>
      )}
    </div>
  );
}

export function GroupedBars({ data, labels, h = 140 }: { data: { a: number; b: number }[]; labels: string[]; h?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 560, pad = { t: 8, r: 8, b: 24, l: 8 };
  const iH = h - pad.t - pad.b;
  const bw = 14, gap = 4, gw = bw * 2 + gap + 10;
  const mxA = Math.max(...data.map(d => d.a), 1), mxB = Math.max(...data.map(d => d.b), 1);
  const xg = (i: number) => pad.l + i * gw;

  return (
    <svg viewBox={`0 0 ${W} ${h}`} style={{ width: "100%", height: h, overflow: "visible" }}>
      {data.map((d, i) => {
        const hA = (d.a / mxA) * iH, hB = (d.b / mxB) * iH;
        const x = xg(i), isHov = hover === i;
        return (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <rect x={x} y={pad.t + iH - hA} width={bw} height={hA} rx={3}
              fill="var(--accent)" opacity={isHov ? 1 : 0.8} />
            <rect x={x + bw + gap} y={pad.t + iH - hB} width={bw} height={hB} rx={3}
              fill="var(--blue)" opacity={isHov ? 0.85 : 0.55} />
            <text x={x + bw + gap / 2} y={pad.t + iH + 16} textAnchor="middle" fontSize={9} fill={isHov ? "var(--text-2)" : "var(--text-3)"}>{labels[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function DonutChart({ segs, size = 130 }: { segs: { label: string; v: number; color: string }[]; size?: number }) {
  const [hov, setHov] = useState<number | null>(null);
  const total = segs.reduce((s, d) => s + d.v, 0);
  const cx = size / 2, r = size * 0.36, sw = size * 0.14;
  let ang = -Math.PI / 2;
  const arcs = segs.map((seg, i) => {
    const a = (seg.v / total) * 2 * Math.PI;
    const x1 = cx + r * Math.cos(ang), y1 = cx + r * Math.sin(ang);
    ang += a;
    const x2 = cx + r * Math.cos(ang), y2 = cx + r * Math.sin(ang);
    return { d: `M${x1},${y1} A${r},${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x2},${y2}`, color: seg.color, a, i };
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {arcs.map((arc) => (
        <path key={arc.i} d={arc.d} fill="none" stroke={arc.color} strokeWidth={hov === arc.i ? sw + 3 : sw}
          strokeLinecap="butt" style={{ transition: "stroke-width 0.2s" }}
          onMouseEnter={() => setHov(arc.i)} onMouseLeave={() => setHov(null)} />
      ))}
      <text x={cx} y={cx + 5} textAnchor="middle" fontSize={size * 0.16}
        fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fill="var(--text)">{total}</text>
      <text x={cx} y={cx + 18} textAnchor="middle" fontSize={size * 0.09} fill="var(--text-3)">sessions</text>
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   TOAST
───────────────────────────────────────────────────────────────────────────── */
export function Toast({ msg, type = "success", onClose }: { msg: string; type?: "success" | "info" | "warning"; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  const colors: Record<string, string> = { success: "var(--accent)", info: "var(--blue)", warning: "var(--orange)" };
  const icons: Record<string, string> = { success: "check", info: "bell", warning: "zap" };
  const c = colors[type];
  return (
    <div className="toast">
      <div className="toast-icon" style={{ background: `${c}18` }}>
        <I n={icons[type]} s={16} c={c} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 2 }}>{msg}</div>
        <div style={{ fontSize: 11, color: "var(--text-3)" }}>Just now</div>
      </div>
      <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-3)", padding: 2 }}>
        <I n="x" s={14} />
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   STAT TILE
───────────────────────────────────────────────────────────────────────────── */
export function StatTile({ icon, label, value, unit, sub, delta, spark, accent = "accent" }: {
  icon: string; label: string; value: string; unit?: string; sub?: string;
  delta?: number; spark?: number[]; accent?: string;
}) {
  const up = delta !== undefined && delta >= 0;
  const accentColor: Record<string, string> = {
    accent: "var(--accent)", blue: "var(--blue)", orange: "var(--orange)", red: "var(--red)", teal: "var(--teal)"
  };
  const c = accentColor[accent] || "var(--accent)";
  const bgMap: Record<string, string> = {
    accent: "var(--accent-bg)", blue: "var(--blue-bg)", orange: "var(--orange-bg)", red: "var(--red-bg)", teal: "var(--teal-bg)"
  };
  return (
    <div className={`stat-tile ${accent}`}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{ width: 33, height: 33, borderRadius: 8, background: bgMap[accent], display: "flex", alignItems: "center", justifyContent: "center" }}>
            <I n={icon} s={16} c={c} />
          </div>
          <span style={{ fontSize: 11, fontWeight: 500, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</span>
        </div>
        {delta !== undefined && (
          <span className={`badge ${up ? "badge-green" : "badge-red"}`}>
            <I n={up ? "arrowU" : "arrowD"} s={9} c={up ? "var(--accent)" : "var(--red)"} />
            {Math.abs(delta)}%
          </span>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
            <span className="stat-value" style={{ fontSize: 30 }}>{value}</span>
            {unit && <span style={{ fontSize: 13, color: "var(--text-3)" }}>{unit}</span>}
          </div>
          {sub && <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>{sub}</div>}
        </div>
        {spark && <div style={{ flex: "0 0 70px" }}><SparkBars data={spark} color={c} h={38} /></div>}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   SECTION HEADER
───────────────────────────────────────────────────────────────────────────── */
export function SectionHeader({ title, sub, action, onAction }: { title: string; sub?: string; action?: string; onAction?: () => void }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
      <div>
        <h3 style={{ fontSize: 19, fontWeight: 700, color: "var(--text)", lineHeight: 1.2 }}>{title}</h3>
        {sub && <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}>{sub}</p>}
      </div>
      {action && <button className="btn-ghost" style={{ fontSize: 12 }} onClick={onAction}>{action}</button>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   PAGE: DASHBOARD
───────────────────────────────────────────────────────────────────────────── */

/* ─────────────────────────────────────────────────────────────────────────────
   STATES (loading, empty)
───────────────────────────────────────────────────────────────────────────── */
export function PageLoading({ label = "Loading…" }: { label?: string }) {
  return <div style={{ padding: 60, textAlign: "center", color: "var(--text-3)", fontSize: 13 }}>{label}</div>;
}

export function EmptyState({ title, text, actionLabel, onAction }: {
  title: string; text?: string; actionLabel?: string; onAction?: () => void;
}) {
  return (
    <div className="card" style={{ padding: "36px 24px", textAlign: "center" }}>
      <div style={{ fontFamily: "Barlow Condensed, sans-serif", fontSize: 20, fontWeight: 800, color: "var(--text)", marginBottom: 6 }}>{title}</div>
      {text && <p style={{ fontSize: 13, color: "var(--text-3)", maxWidth: 440, margin: "0 auto", lineHeight: 1.5 }}>{text}</p>}
      {actionLabel && onAction && (
        <button className="btn-primary" style={{ marginTop: 16 }} onClick={onAction}>{actionLabel}</button>
      )}
    </div>
  );
}

export function InlineEmpty({ text }: { text: string }) {
  return <p style={{ fontSize: 12.5, color: "var(--text-3)", padding: "18px 0", lineHeight: 1.5 }}>{text}</p>;
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <div style={{ background: "var(--red-bg)", border: "1px solid rgba(255,82,82,0.25)", color: "var(--red)", borderRadius: 10, padding: "10px 14px", fontSize: 12.5 }}>
      {message}
    </div>
  );
}
