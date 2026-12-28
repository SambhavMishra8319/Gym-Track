// Export, restore and merging. Used by "Restore from a backup" and when a guest signs in.
// Pure functions: nothing here touches the network or React.
import { getDailyTotals } from "../utils/nutrition.js";

export const DATA_COLLECTIONS = ["workouts", "templates", "weights", "bodyMetrics", "mindLogs", "goals", "customFoods", "diet"];
const MAX_ENTRY = 900_000; // Firestore refuses documents over 1 MiB
const isObject = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const isDay = (v) => /^\d{4}-\d{2}-\d{2}/.test(String(v || ""));
const isExerciseList = (v) => Array.isArray(v) && v.every((e) => isObject(e) && typeof e.name === "string" && Array.isArray(e.sets) && e.sets.every((s) => isObject(s) && (s.drops === undefined || (Array.isArray(s.drops) && s.drops.every(isObject)))));

/** What each kind of entry needs so that no screen can break on it. */
const VALID = {
  workouts: (d) => isExerciseList(d.exercises) && (isDay(d.date) || isDay(d.createdAt)),
  templates: (d) => typeof d.name === "string" && isExerciseList(d.exercises),
  weights: (d) => isDay(d.date) && Number(d.weight) > 0,
  bodyMetrics: (d) => isDay(d.date),
  mindLogs: (d) => isDay(d.date),
  goals: (d) => typeof d.title === "string",
  customFoods: (d) =>
    typeof d.name === "string" && Array.isArray(d.n) && d.n.length === 5 && d.n.every(Number.isFinite) &&
    Array.isArray(d.servings) && d.servings.length > 0 && d.servings.every((s) => Array.isArray(s) && typeof s[0] === "string" && s[1] > 0),
  diet: (d, id) => /^\d{4}-\d{2}-\d{2}$/.test(id) && (d.meals === undefined || (isObject(d.meals) && Object.values(d.meals).every((m) => Array.isArray(m) && m.every(isObject)))),
};
// An id becomes part of a database path, so anything that could change that path is refused.
const safeId = (id) => /^[\w-]{1,200}$/.test(id) && !/^__.*__$/.test(id);

export function createBackup(raw, app) {
  const { profile, ...rest } = raw;
  return JSON.stringify({ app: app.name, version: app.version, format: 1, exportedAt: new Date().toISOString(), profile: { displayName: profile?.me?.displayName || "" }, ...rest }, null, 2);
}

/** Reads a backup file. Throws a message fit to show; entries it can't use are counted, not hidden. */
export function parseBackup(text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a GymTrack backup. Choose the .json file from “Export everything”.");
  }
  if (!isObject(file) || !DATA_COLLECTIONS.some((c) => isObject(file[c]))) throw new Error("That file isn't a GymTrack backup. Choose the .json file from “Export everything”.");
  const data = {};
  let skipped = 0;
  let count = 0;
  for (const name of DATA_COLLECTIONS) {
    data[name] = {};
    for (const [id, entry] of Object.entries(isObject(file[name]) ? file[name] : {})) {
      if (!safeId(id) || !isObject(entry) || !VALID[name](entry, id) || JSON.stringify(entry).length > MAX_ENTRY) {
        skipped += 1;
        continue;
      }
      const { uid, id: _, ...clean } = entry; // ownership always comes from the signed-in account
      data[name][id] = clean;
      count += 1;
    }
  }
  if (isObject(file.settings?.preferences)) data.settings = { preferences: file.settings.preferences };
  if (typeof file.profile?.displayName === "string" && file.profile.displayName) data.profile = { me: { displayName: file.profile.displayName.slice(0, 60) } };
  return { data, count, skipped, exportedAt: file.exportedAt || "" };
}

function mergeDay(mine = {}, theirs = {}, date) {
  const meals = {};
  for (const meal of new Set([...Object.keys(mine.meals || {}), ...Object.keys(theirs.meals || {})])) {
    const have = mine.meals?.[meal] || [];
    const ids = new Set(have.map((f) => f.id));
    meals[meal] = [...have, ...(theirs.meals?.[meal] || []).filter((f) => !f.id || !ids.has(f.id))];
  }
  return { ...theirs, ...mine, date, meals, water: Math.max(mine.water || 0, theirs.water || 0), totals: getDailyTotals(meals) };
}

/**
 * The writes needed to add `incoming` to `current`. Nothing already there is replaced: a day of food
 * that exists on both sides is combined, and running it twice changes nothing the second time.
 */
export function mergeWrites(current, incoming, uid = "") {
  const writes = [];
  // Goals from every account share one collection, so an id from another account's backup is already
  // taken there. Tagging it with this account keeps it free, and the same on every restore.
  const tag = uid && `-${uid.slice(0, 10)}`;
  const idFor = (name, id) => (name === "goals" && tag && !id.endsWith(tag) ? id + tag : id);
  for (const name of DATA_COLLECTIONS) {
    for (const [id, data] of Object.entries(incoming[name] || {})) {
      const mine = current[name]?.[id] || current[name]?.[idFor(name, id)];
      if (!mine) writes.push({ name, id: idFor(name, id), data });
      else if (name === "diet") {
        const merged = mergeDay(mine, data, id);
        const size = (d) => Object.values(d.meals || {}).flat().length;
        if (size(merged) !== size(mine) || merged.water !== (mine.water || 0)) writes.push({ name, id, data: merged });
      }
    }
  }
  const theirs = incoming.settings?.preferences;
  if (theirs) {
    const mine = current.settings?.preferences;
    const names = new Set((mine?.customExercises || []).map((e) => e.name));
    const extra = (theirs.customExercises || []).filter((e) => isObject(e) && typeof e.name === "string" && !names.has(e.name));
    if (!mine?.onboarded) writes.push({ name: "settings", id: "preferences", data: { ...theirs, ...mine, customExercises: [...(mine?.customExercises || []), ...extra] } });
    else if (extra.length) writes.push({ name: "settings", id: "preferences", data: { customExercises: [...(mine.customExercises || []), ...extra] } });
  }
  const me = current.profile?.me || {};
  const profile = Object.fromEntries(Object.entries(incoming.profile?.me || {}).filter(([k, v]) => ["displayName", "photoURL"].includes(k) && v && !me[k]));
  if (Object.keys(profile).length) writes.push({ name: "profile", id: "me", data: profile });
  return writes;
}
