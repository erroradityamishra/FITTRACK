export function initialsOf(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map(part => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "FT"
  );
}

export function formatDay(day: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  return new Date(`${day}T12:00:00`).toLocaleDateString("en-US", options);
}

// "Today", "Yesterday", "3 days ago", or a date for anything older.
export function daysAgoLabel(day: string, today: string): string {
  const diff = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff > 1) return `${diff} days ago`;
  return formatDay(day);
}

export function monthLabel(key: string): string {
  return new Date(`${key}-01T12:00:00`).toLocaleDateString("en-US", { month: "short" });
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}h ${rest}m` : `${rest}m`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
