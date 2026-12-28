import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "./StoreProvider";
import { newId } from "../utils/nutrition";
import { todayKey } from "../lib/dates";
import { FIELDS, hasValues, typeOf } from "../lib/training";
import { findExercise, getExerciseMuscleGroup, normalizeExerciseName } from "../data/exerciseDatabase";
import { toDisplay, toKg } from "../lib/units";
import { tidy } from "../lib/superset";
import { buzz, cancelRestAlert, scheduleRestAlert } from "../native";

// The workout in progress. It is written to disk on every change, so a crash, a phone call or a
// dead battery never loses a set.
const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

const load = (key) => {
  try {
    const d = JSON.parse(localStorage.getItem(key));
    return d?.exercises ? d : null;
  } catch {
    return null;
  }
};

const GUEST_DRAFT = "gymtrack:draft:guest";

export function SessionProvider({ children }) {
  const { user, unit, settings, save } = useStore();
  const key = `gymtrack:draft:${user.uid}`;
  const [draft, setDraft] = useState(() => load(key) || load(GUEST_DRAFT)); // signing up mid-workout carries it along
  const [rest, setRest] = useState(() => (draft?.rest?.endsAt > Date.now() ? draft.rest : null));
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    try {
      if (draft) localStorage.setItem(key, JSON.stringify({ ...draft, rest }));
      else localStorage.removeItem(key);
    } catch (err) {
      console.error("Could not store the workout in progress:", err);
    }
  }, [draft, rest, key]);
  useEffect(() => {
    if (key !== GUEST_DRAFT) localStorage.removeItem(GUEST_DRAFT); // now stored under the account
  }, [key]);

  const makeExercise = useCallback(
    (ex, done = false) => {
      const type = typeOf(ex);
      const typed = (s) => Object.fromEntries(FIELDS[type].map((f) => [f, f === "weight" ? toDisplay(s[f], unit) : s[f] === undefined || s[f] === null ? "" : String(s[f])]));
      const sets = (ex.sets?.length ? ex.sets : [{}, {}, {}]).map((s) => ({
        ...typed(s),
        ...(s.drops?.length ? { drops: s.drops.map((d) => ({ ...typed(d), id: newId() })) } : {}),
        ...(s.warmup ? { warmup: true } : {}),
        id: newId(),
        done: done && hasValues(s, type),
      }));
      const known = getExerciseMuscleGroup(ex.name);
      return { id: newId(), name: ex.name, type, muscleGroup: known !== "Custom" ? known : ex.muscleGroup || "Custom", notes: ex.notes || "", target: ex.target || "", ...(ex.superset ? { superset: ex.superset } : {}), sets };
    },
    [unit]
  );

  const start = useCallback(
    ({ name = "", exercises = [], workout = null, date = todayKey() } = {}) => {
      setRest(null);
      cancelRestAlert();
      setDraft({
        editing: workout ? { id: workout.id, createdAt: workout.createdAt, durationSec: workout.durationSec || 0 } : null,
        name: workout?.name || name,
        date: workout?.date || date,
        notes: workout?.notes || "",
        unit,
        startedAt: Date.now(),
        exercises: (workout?.exercises || exercises).map((ex) => makeExercise(ex, Boolean(workout))),
      });
    },
    [makeExercise, unit]
  );

  // Changing kg/lbs mid-workout converts what is already typed in.
  useEffect(() => {
    setDraft((d) => {
      if (!d || d.unit === unit) return d;
      const convert = (s) => ("weight" in s ? { ...s, weight: toDisplay(toKg(s.weight, d.unit), unit), ...(s.drops ? { drops: s.drops.map(convert) } : {}) } : s);
      return { ...d, unit, exercises: d.exercises.map((ex) => ({ ...ex, sets: ex.sets.map(convert) })) };
    });
  }, [unit]);

  const patch = useCallback((p) => setDraft((d) => d && { ...d, ...p }), []);
  const patchExercise = useCallback(
    (id, fn) => setDraft((d) => d && { ...d, exercises: d.exercises.map((ex) => (ex.id === id ? { ...ex, ...fn(ex) } : ex)) }),
    []
  );

  const startRest = useCallback(
    (seconds) => {
      const next = { endsAt: Date.now() + seconds * 1000, total: seconds };
      setRest(next);
      scheduleRestAlert(next.endsAt, settings.sound);
    },
    [settings.sound]
  );
  const adjustRest = useCallback(
    (delta) => {
      if (!rest) return;
      const next = { endsAt: Math.max(Date.now(), rest.endsAt + delta * 1000), total: Math.max(1, rest.total + delta) };
      setRest(next);
      cancelRestAlert();
      scheduleRestAlert(next.endsAt, settings.sound);
    },
    [rest, settings.sound]
  );
  const stopRest = useCallback(() => {
    setRest(null);
    cancelRestAlert();
  }, []);

  /** The finished workout in stored form (kg, only ticked sets). Null when nothing is ticked. */
  const result = useCallback(() => {
    const d = draftRef.current;
    if (!d) return null;
    const stored = (s, type) => Object.fromEntries(FIELDS[type].map((f) => [f, f === "weight" ? toKg(s[f], unit) : s[f] !== "" && Number.isFinite(Number(s[f])) ? Number(s[f]) : s[f]]));
    const dropsOf = (s) => (s.drops || []).filter((x) => x.reps !== "");
    const exercises = tidy(d.exercises
      .map((ex) => ({
        name: normalizeExerciseName(ex.name),
        originalName: ex.name,
        type: ex.type,
        muscleGroup: ex.muscleGroup,
        isCustom: !findExercise(ex.name),
        notes: ex.notes,
        target: ex.target,
        ...(ex.superset ? { superset: ex.superset } : {}),
        sets: ex.sets
          .filter((s) => s.done)
          .map((s) => ({
            ...stored(s, ex.type),
            ...(dropsOf(s).length ? { drops: dropsOf(s).map((x) => stored(x, ex.type)) } : {}),
            ...(s.warmup ? { warmup: true } : {}),
          })),
      }))
      .filter((ex) => ex.sets.length))
      .map((ex, order) => ({ ...ex, order }));
    if (!exercises.length) return null;
    const backdated = d.date !== todayKey();
    return {
      name: d.name.trim(),
      date: d.date,
      notes: d.notes.trim(),
      exercises,
      createdAt: d.editing?.createdAt || new Date().toISOString(),
      durationSec: d.editing ? d.editing.durationSec : backdated ? 0 : Math.min(6 * 3600, Math.round((Date.now() - d.startedAt) / 1000)),
      ...(d.editing ? { updatedAt: new Date().toISOString() } : {}),
    };
  }, [unit]);

  const finish = useCallback(() => {
    const workout = result();
    if (!workout) return null;
    const id = save("workouts", workout, draftRef.current.editing?.id);
    setDraft(null);
    stopRest();
    buzz("success");
    return { ...workout, id };
  }, [result, save, stopRest]);

  const discard = useCallback(() => {
    setDraft(null);
    stopRest();
  }, [stopRest]);

  const value = useMemo(
    () => ({ draft, rest, start, patch, patchExercise, makeExercise, startRest, adjustRest, stopRest, result, finish, discard }),
    [draft, rest, start, patch, patchExercise, makeExercise, startRest, adjustRest, stopRest, result, finish, discard]
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
