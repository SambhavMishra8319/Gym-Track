// All dates in the app are local-calendar "YYYY-MM-DD" strings. toISOString() is UTC, which
// logs the wrong day for part of every day outside GMT, so it is never used for dates.
const pad = (n) => String(n).padStart(2, "0");

export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => toKey(new Date());

export function fromKey(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(key || ""));
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(key);
  return Number.isNaN(d.getTime()) ? new Date(0) : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Monday of the week containing `key`. */
export function weekStart(key) {
  const d = fromKey(key);
  return addDays(toKey(d), -((d.getDay() + 6) % 7));
}

export const formatDate = (key, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  fromKey(key).toLocaleDateString(undefined, opts);

export function relativeDay(key, today = todayKey()) {
  if (key === today) return "Today";
  if (key === addDays(today, -1)) return "Yesterday";
  if (key > addDays(today, -7) && key < today) return formatDate(key, { weekday: "long" });
  return formatDate(key, { weekday: "short", day: "numeric", month: "short" });
}

export function clock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}
