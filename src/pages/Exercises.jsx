import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { PageHeader } from "../components/ui";
import { filterExercises, GroupChips, SearchBox, useExercises } from "../components/ExercisePicker";
import { MUSCLE_GROUPS } from "../data/exerciseDatabase";
import { useStore } from "../store/StoreProvider";
import { bestOf } from "../lib/training";
import { withUnit } from "../lib/units";

export default function Exercises() {
  const { exercises, history } = useExercises();
  const { unit } = useStore();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const results = filterExercises(exercises, query, group);
  return (
    <>
      <PageHeader title="Exercises" sub={`${exercises.length} exercises with technique cues and your history`} back="/" />
      <div className="space-y-3">
        <SearchBox label="Search exercises" placeholder="Bench, dumbbell, biceps…" value={query} onChange={setQuery} />
        <GroupChips value={group} onChange={setGroup} groups={MUSCLE_GROUPS.filter((g) => exercises.some((e) => e.muscleGroup === g))} />
        <ul className="list grid gap-x-10 md:grid-cols-2">
          {results.map((e) => {
            const best = bestOf(history.get(e.name));
            return (
              <li key={e.name}>
                <Link className="row" to={`/exercises/${encodeURIComponent(e.name)}`}>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{e.name}</span><span className="block text-sm text-muted">{e.muscleGroup} · {e.equipment}</span></span>
                  {best.weight > 0 && <span className="num text-lg">{withUnit(best.weight, unit)}</span>}
                  <ChevronRight size={18} className="text-muted" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
        {!results.length && <p className="py-10 text-center text-muted">No exercise matches. You can create your own while logging a workout.</p>}
      </div>
    </>
  );
}
