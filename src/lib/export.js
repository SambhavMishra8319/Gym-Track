import { steps, typeOf } from "./training.js";
import { partners } from "./superset.js";

const cell = (v) => {
  const s = String(v ?? "");
  // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
  const safe = /^[=+\-@]/.test(s) && !Number.isFinite(Number(s)) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function workoutsToCsv(workouts) {
  const rows = [["Date", "Workout", "Exercise", "Muscle group", "Set", "Set type", "Weight (kg)", "Reps", "Seconds", "Minutes", "Distance", "Distance unit", "Notes", "Superset with"]];
  for (const w of [...workouts].reverse()) {
    for (const ex of w.exercises || []) {
      const superset = partners(w.exercises, ex).map((e) => e.name).join(" + ");
      // The steps of a drop set share its set number.
      (ex.sets || []).forEach((set, i) => steps(set).forEach((s, step) => rows.push([w.date, w.name, ex.name, ex.muscleGroup, i + 1, step ? "Drop" : s.warmup ? "Warm-up" : "Working", s.weight, s.reps, s.duration, s.time, s.distance, s.distance ? (typeOf(ex) === "carry" ? "m" : "km") : "", i || step ? "" : ex.notes, superset])));
    }
  }
  return rows.map((r) => r.map(cell).join(",")).join("\r\n");
}
