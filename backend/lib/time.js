// Day keys are local calendar dates (YYYY-MM-DD) sent by the browser, so a
// workout logged at 11 PM in India still counts as that day.
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const pad = n => String(n).padStart(2, "0");

export function isDayKey(value) {
  return typeof value === "string" && DAY_RE.test(value);
}

export function dayKeyFromDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Uses the client's "today" when valid, otherwise the server's local date.
export function resolveToday(value) {
  return isDayKey(value) ? value : dayKeyFromDate(new Date());
}

export function addDays(day, amount) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + amount)).toISOString().slice(0, 10);
}

// Last n day keys ending at `today`, oldest first.
export function lastDays(today, n) {
  return Array.from({ length: n }, (_, i) => addDays(today, -(n - 1 - i)));
}

// Last n "YYYY-MM" keys ending at today's month, oldest first.
export function lastMonths(today, n) {
  let year = Number(today.slice(0, 4));
  let month = Number(today.slice(5, 7));
  const keys = [];
  for (let i = 0; i < n; i++) {
    keys.unshift(`${year}-${pad(month)}`);
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
  }
  return keys;
}

export function weekdayLabel(day) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}
