import { typeOf } from "./training.js";

const cell = (v) => {
  const s = String(v ?? "");
  // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
  const safe = /^[=+\-@]/.test(s) && !Number.isFinite(Number(s)) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function workoutsToCsv(workouts) {
  const rows = [["Date", "Workout", "Exercise", "Muscle group", "Set", "Set type", "Weight (kg)", "Reps", "Seconds", "Minutes", "Distance", "Distance unit", "Notes"]];
  for (const w of [...workouts].reverse()) {
    for (const ex of w.exercises || []) {
      (ex.sets || []).forEach((s, i) => rows.push([w.date, w.name, ex.name, ex.muscleGroup, i + 1, s.warmup ? "Warm-up" : "Working", s.weight, s.reps, s.duration, s.time, s.distance, s.distance ? (typeOf(ex) === "carry" ? "m" : "km") : "", i ? "" : ex.notes]));
    }
  }
  return rows.map((r) => r.map(cell).join(",")).join("\r\n");
}
