// Pure training maths: no React, no Firebase, covered by tests/.
import { normalizeExerciseName, getExerciseMuscleGroup, getExerciseType } from "../data/exerciseDatabase.js";
import { addDays, fromKey, toKey, todayKey, weekStart } from "./dates.js";
import { isNumeric, toDisplay, toKg } from "./units.js";

export const FIELDS = {
  strength: ["weight", "reps"],
  carry: ["weight", "distance"],
  cardio: ["time", "distance"],
  duration: ["duration"],
};

export const typeOf = (ex) => (FIELDS[ex?.type] ? ex.type : getExerciseType(ex?.name));
export const workoutDate = (w) => (w.date ? toKey(fromKey(w.date)) : toKey(fromKey(w.createdAt)));

/** Reads weights from old free-text logs too: "body" is 0, "20/20" is 40 (both hands). */
export function parseWeight(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (!value) return 0;
  return String(value)
    .split("/")
    .reduce((sum, part) => sum + (Number(part.replace(/[^0-9.]/g, "")) || 0), 0);
}
const num = (v) => (isNumeric(v) ? Number(v) : 0);

/**
 * A drop set is one set with `drops`: lighter steps done straight after it without rest.
 * This lists every step on its own, the set itself first.
 */
export const steps = ({ drops, ...set }) => [set, ...(drops || []).map((d) => ({ ...d, ...(set.warmup ? { warmup: true } : {}) }))];

export const setVolume = (set) => steps(set).reduce((sum, s) => sum + num(s.reps) * parseWeight(s.weight), 0);

/** Epley estimate. Past ~15 reps the formula stops meaning anything, so it returns 0. */
export function estimate1RM(weight, reps) {
  const w = parseWeight(weight);
  const r = num(reps);
  if (!w || r < 1 || r > 15) return 0;
  return r === 1 ? w : w * (1 + r / 30);
}

export const hasValues = (set, type) => FIELDS[type].some((f) => set[f] !== "" && set[f] !== undefined && set[f] !== null);

/** The shape of a set without its numbers, for plans. */
export const outline = (set) => ({ ...(set?.warmup ? { warmup: true } : {}), ...(set?.drops?.length ? { drops: set.drops.map(() => ({})) } : {}) });

/** Warm-ups are kept in the log but never count as volume, working sets or records. */
const working = (sets) => (sets || []).filter((s) => !s.warmup);

export function summarize(workout) {
  let volume = 0;
  let sets = 0;
  let reps = 0;
  for (const ex of workout.exercises || []) {
    for (const s of working(ex.sets)) {
      sets += 1;
      reps += steps(s).reduce((sum, x) => sum + num(x.reps), 0);
      volume += setVolume(s);
    }
  }
  return { volume, sets, reps, exercises: (workout.exercises || []).length };
}

export function formatSet(set, type, unit) {
  if (set.drops?.length) return steps(set).map((s) => formatSet(s, type, unit)).join(" → ");
  const weight = isNumeric(set.weight) && Number(set.weight) > 0 ? `${toDisplay(set.weight, unit)} ${unit}` : set.weight && !isNumeric(set.weight) ? String(set.weight) : "";
  const suffix = (v, u) => (isNumeric(v) ? `${v} ${u}` : v || "");
  const parts = {
    strength: weight ? [weight, set.reps ? `× ${set.reps}` : ""] : [set.reps ? `${set.reps} reps` : ""],
    carry: [weight, suffix(set.distance, "m")],
    cardio: [suffix(set.time, "min"), suffix(set.distance, "km")],
    duration: [suffix(set.duration, "sec")],
  }[type];
  return parts.filter(Boolean).join(type === "strength" ? " " : " · ") || "–";
}

/** Map of exercise name -> { name, muscleGroup, type, sessions: oldest first }. */
export function buildHistory(workouts) {
  const map = new Map();
  const ordered = [...workouts].sort((a, b) => workoutDate(a).localeCompare(workoutDate(b)) || String(a.createdAt).localeCompare(String(b.createdAt)));
  for (const w of ordered) {
    for (const ex of w.exercises || []) {
      if (!ex.sets?.length) continue;
      const name = normalizeExerciseName(ex.name || ex.originalName);
      if (!map.has(name)) {
        const known = getExerciseMuscleGroup(name);
        map.set(name, { name, muscleGroup: known !== "Custom" ? known : ex.muscleGroup || "Custom", type: typeOf(ex), sessions: [] });
      }
      const session = { date: workoutDate(w), workoutId: w.id, sets: ex.sets, notes: ex.notes || "", topWeight: 0, topReps: 0, e1rm: 0, volume: 0 };
      for (const s of working(ex.sets)) {
        for (const step of steps(s)) {
          const weight = parseWeight(step.weight);
          if (weight > session.topWeight || (weight === session.topWeight && num(step.reps) > session.topReps)) {
            session.topWeight = weight;
            session.topReps = num(step.reps);
          }
          session.e1rm = Math.max(session.e1rm, estimate1RM(step.weight, step.reps));
        }
        session.volume += setVolume(s);
      }
      map.get(name).sessions.push(session);
    }
  }
  return map;
}

export function bestOf(entry) {
  const best = { weight: 0, reps: 0, e1rm: 0, volume: 0, date: "", e1rmDate: "" };
  for (const s of entry?.sessions || []) {
    if (s.topWeight > best.weight || (s.topWeight === best.weight && s.topReps > best.reps)) {
      best.weight = s.topWeight;
      best.reps = s.topReps;
      best.date = s.date;
    }
    if (s.e1rm > best.e1rm) {
      best.e1rm = s.e1rm;
      best.e1rmDate = s.date;
    }
    best.volume = Math.max(best.volume, s.volume);
  }
  return best;
}

/** "weight" | "e1rm" | null. The first time an exercise is ever logged is a baseline, not a record. */
export function recordKind(set, best) {
  if (set.warmup || !best || !best.weight) return null;
  const w = parseWeight(set.weight);
  if (!num(set.reps)) return null;
  if (w > best.weight) return "weight";
  if (estimate1RM(set.weight, set.reps) > best.e1rm + 0.01) return "e1rm";
  return null;
}

export function findRecords(workout, otherWorkouts) {
  const history = buildHistory(otherWorkouts);
  const out = [];
  for (const ex of workout.exercises || []) {
    const name = normalizeExerciseName(ex.name);
    if (typeOf(ex) !== "strength" || !history.has(name)) continue;
    const best = bestOf(history.get(name));
    let top = null;
    for (const s of (ex.sets || []).flatMap(steps)) {
      const kind = recordKind(s, best);
      if (kind && (!top || estimate1RM(s.weight, s.reps) > estimate1RM(top.set.weight, top.set.reps))) top = { name, kind, set: s };
    }
    if (top) out.push(top);
  }
  return out;
}

/** Simple double progression: every set at the target reps last time means it is time to add weight. */
export function suggestNext(lastSession, targetReps, unit = "kg") {
  const target = parseInt(targetReps, 10);
  if (!lastSession?.topWeight || !target) return null;
  const top = working(lastSession.sets).filter((s) => parseWeight(s.weight) === lastSession.topWeight);
  if (!top.length || !top.every((s) => num(s.reps) >= target)) return null;
  // Step in plates the person actually has: 5 lb is not 2.5 kg.
  if (unit === "lbs") return toKg(Number(toDisplay(lastSession.topWeight, "lbs")) + (lastSession.topWeight >= 40 ? 5 : 2.5), "lbs");
  return lastSession.topWeight + (lastSession.topWeight >= 40 ? 2.5 : 1.25);
}

export function weeklyTotals(workouts, weeks = 8, today = todayKey()) {
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  const rows = Array.from({ length: weeks }, (_, i) => ({ week: addDays(first, i * 7), volume: 0, sets: 0, days: new Set(), minutes: 0 }));
  const index = new Map(rows.map((r) => [r.week, r]));
  for (const w of workouts) {
    const date = workoutDate(w);
    const row = index.get(weekStart(date));
    if (!row || date > today) continue;
    const s = summarize(w);
    row.volume += s.volume;
    row.sets += s.sets;
    row.minutes += Math.round((w.durationSec || 0) / 60);
    row.days.add(date);
  }
  return rows.map((r) => ({ ...r, days: r.days.size }));
}

export function muscleSets(workouts, since) {
  const map = {};
  for (const w of workouts) {
    if (workoutDate(w) < since) continue;
    for (const ex of w.exercises || []) {
      const known = getExerciseMuscleGroup(ex.name);
      const group = known !== "Custom" ? known : ex.muscleGroup || "Custom";
      map[group] = (map[group] || 0) + working(ex.sets).length;
    }
  }
  return Object.entries(map).map(([name, sets]) => ({ name, sets })).sort((a, b) => b.sets - a.sets);
}

export function streaks(workouts, weeklyGoal = 3, today = todayKey()) {
  const days = [...new Set(workouts.map(workoutDate))].filter((d) => d <= today).sort();
  const set = new Set(days);

  // Not having trained yet today does not break a streak; missing yesterday does.
  let current = 0;
  for (let d = set.has(today) ? today : addDays(today, -1); set.has(d); d = addDays(d, -1)) current += 1;
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }

  const perWeek = new Map();
  for (const d of days) perWeek.set(weekStart(d), (perWeek.get(weekStart(d)) || 0) + 1);
  const hit = (wk) => (perWeek.get(wk) || 0) >= weeklyGoal;
  const thisWeek = weekStart(today);
  let weeks = 0;
  for (let wk = hit(thisWeek) ? thisWeek : addDays(thisWeek, -7); hit(wk); wk = addDays(wk, -7)) weeks += 1;
  let longestWeeks = 0;
  run = 0;
  if (days.length) {
    for (let wk = weekStart(days[0]); wk <= thisWeek; wk = addDays(wk, 7)) {
      run = hit(wk) ? run + 1 : 0;
      longestWeeks = Math.max(longestWeeks, run);
    }
  }
  return { current, longest, weeks, longestWeeks, thisWeek: perWeek.get(thisWeek) || 0, days: days.length, dates: set };
}

export function achievements(workouts, weeklyGoal) {
  const s = streaks(workouts, weeklyGoal);
  const history = buildHistory(workouts);
  const volume = workouts.reduce((sum, w) => sum + summarize(w).volume, 0);
  const heaviest = Math.max(0, ...[...history.values()].map((h) => bestOf(h).weight));
  const tiers = (group, value, unit, list) => list.map(([goal, name]) => ({ id: `${group}-${goal}`, group, name, goal, value, unit, done: value >= goal }));
  return [
    ...tiers("Sessions", workouts.length, "workouts", [[1, "First rep"], [10, "Warmed up"], [50, "Regular"], [100, "Century"], [365, "Full year"], [1000, "Lifer"]]),
    ...tiers("Consistency", s.longestWeeks, "weeks on goal", [[2, "Two in a row"], [4, "Solid month"], [12, "Quarter strong"], [26, "Half year"], [52, "Year-rounder"]]),
    ...tiers("Total lifted", Math.round(volume), "kg", [[1000, "First tonne"], [10000, "Ten tonnes"], [100000, "Freight train"], [500000, "Jumbo jet"], [1000000, "Million club"]]),
    ...tiers("Heaviest set", heaviest, "kg", [[60, "One plate a side"], [100, "Two plates a side"], [140, "Three plates a side"], [180, "Four plates a side"]]),
    ...tiers("Variety", history.size, "exercises", [[10, "Explorer"], [25, "All-rounder"], [50, "Encyclopedia"]]),
  ];
}
