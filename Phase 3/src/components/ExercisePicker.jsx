import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Choice, Field, Sheet } from "./ui";
import { useStore } from "../store/StoreProvider";
import { EXERCISE_DATABASE, MUSCLE_GROUPS, findExercise, getExerciseType, normalizeExerciseName } from "../data/exerciseDatabase";
import { buildHistory } from "../lib/training";

/** Built-in exercises plus anything the person has created or logged under their own name. */
export function useExercises() {
  const { workouts, settings } = useStore();
  return useMemo(() => {
    const history = buildHistory(workouts);
    const all = new Map(EXERCISE_DATABASE.map((e) => [e.name, e]));
    for (const c of settings.customExercises) if (!all.has(c.name)) all.set(c.name, { ...c, equipment: "Custom", aliases: [], custom: true });
    for (const h of history.values()) if (!all.has(h.name)) all.set(h.name, { name: h.name, muscleGroup: h.muscleGroup, type: h.type, equipment: "Custom", aliases: [], custom: true });
    return { exercises: [...all.values()], history };
  }, [workouts, settings.customExercises]);
}

export function filterExercises(exercises, query, group) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return exercises.filter((e) => {
    if (group !== "All" && e.muscleGroup !== group) return false;
    const text = [e.name, e.muscleGroup, e.equipment, ...e.aliases].join(" ").toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

export function SearchBox({ value, onChange, placeholder, label }) {
  return (
    <div className="relative">
      <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
      <input type="search" aria-label={label} className="field !pl-11" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function GroupChips({ value, onChange, groups }) {
  return (
    <div className="scroller" role="group" aria-label="Muscle group">
      {["All", ...groups].map((g) => <button key={g} className="chip" aria-pressed={value === g} onClick={() => onChange(g)}>{g}</button>)}
    </div>
  );
}

export function ExercisePicker({ title = "Add exercise", onPick, onClose }) {
  const { exercises, history } = useExercises();
  const { settings, saveSettings } = useStore();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ muscleGroup: "Chest", type: "strength" });
  const groups = MUSCLE_GROUPS.filter((g) => exercises.some((e) => e.muscleGroup === g));
  const count = (e) => history.get(e.name)?.sessions.length || 0;
  const results = filterExercises(exercises, query, group).sort((a, b) => count(b) - count(a));
  const name = normalizeExerciseName(query);
  const isNew = query.trim().length > 1 && !findExercise(query) && !exercises.some((e) => e.name === name);

  const create = () => {
    const custom = { name, ...form };
    saveSettings({ customExercises: [...settings.customExercises, custom] });
    onPick(custom);
  };

  if (creating) {
    return (
      <Sheet title={`Create “${name}”`} onClose={onClose}>
        <div className="space-y-4">
          <Field label="Muscle group">
            <select className="field" value={form.muscleGroup} onChange={(e) => setForm({ ...form, muscleGroup: e.target.value })}>
              {MUSCLE_GROUPS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-semibold">What do you log?</p>
            <Choice label="What do you log?" value={form.type} onChange={(type) => setForm({ ...form, type })}
              options={[["strength", "Weight and reps"], ["duration", "Seconds"], ["cardio", "Minutes and km"], ["carry", "Weight and metres"]]} />
          </div>
          <button className="btn-primary w-full" onClick={create}>Create exercise</button>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="min-h-[65dvh] space-y-3">
        <SearchBox label="Search exercises" placeholder="Bench, dumbbell, biceps…" value={query} onChange={setQuery} />
        <GroupChips value={group} onChange={setGroup} groups={groups} />
        {isNew && (
          <button className="row border border-dashed border-line" onClick={() => { setForm({ muscleGroup: group === "All" ? "Chest" : group, type: getExerciseType(name) }); setCreating(true); }}>
            <Plus size={20} aria-hidden /> <span>Create <b>{name}</b></span>
          </button>
        )}
        <ul>
          {results.slice(0, 80).map((e) => (
            <li key={e.name}>
              <button className="row" onClick={() => onPick(e)}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{e.name}</span>
                  <span className="block text-sm text-muted">{e.muscleGroup} · {e.equipment}</span>
                </span>
                {count(e) > 0 && <span className="text-sm text-muted">{count(e)}×</span>}
              </button>
            </li>
          ))}
        </ul>
        {!results.length && !isNew && <p className="py-8 text-center text-muted">Nothing matches. Type a full name to create it.</p>}
      </div>
    </Sheet>
  );
}
