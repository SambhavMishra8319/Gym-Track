import { workoutPlans } from "../data/workoutPlans.js";
import { fromKey } from "./dates.js";

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The person's own plan for that weekday wins over the built-in program. */
export function planForDay(dateKey, templates, program) {
  const day = fromKey(dateKey).getDay();
  return templates.find((t) => t.day === day) || workoutPlans.find((p) => p.program === program && p.day === day) || null;
}

/** Rough session length: about 2.5 minutes a set including rest, plus timed cardio. */
export const planMinutes = (plan) =>
  Math.max(5, Math.round((plan.exercises || []).reduce((m, e) => m + (e.type === "cardio" ? Number(e.target) || 10 : (e.sets?.length || 1) * (e.type === "duration" ? 1.5 : 2.5)), 0) / 5) * 5);
