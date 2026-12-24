import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { History as Icon } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { Empty, PageHeader, Section } from "../components/ui";
import { SearchBox } from "../components/ExercisePicker";
import { WorkoutRow } from "../components/WorkoutRow";
import { formatDate } from "../lib/dates";

export default function HistoryPage() {
  const { workouts } = useStore();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(40);
  const found = useMemo(() => {
    const q = query.toLowerCase().trim();
    return q ? workouts.filter((w) => [w.name, w.notes, ...(w.exercises || []).map((e) => e.name)].join(" ").toLowerCase().includes(q)) : workouts;
  }, [workouts, query]);
  const months = new Map();
  for (const w of found.slice(0, limit)) {
    const m = w.date.slice(0, 7);
    months.set(m, [...(months.get(m) || []), w]);
  }
  return (
    <>
      <PageHeader title="History" sub={workouts.length ? `${workouts.length} ${workouts.length === 1 ? "workout" : "workouts"} logged` : undefined} back="/" />
      {!workouts.length ? (
        <Empty icon={Icon} title="No workouts yet" body="Every workout you finish is kept here, with all its sets."><Link className="btn-primary" to="/add">Start a workout</Link></Empty>
      ) : (
        <>
          <SearchBox label="Search history" placeholder="Search by exercise or name" value={query} onChange={setQuery} />
          {[...months].map(([m, list]) => (
            <Section key={m} title={formatDate(`${m}-01`, { month: "long", year: "numeric" })}><ul className="card !p-2">{list.map((w) => <WorkoutRow key={w.id} workout={w} />)}</ul></Section>
          ))}
          {!found.length && <p className="py-12 text-center text-muted">No workout matches “{query}”.</p>}
          {found.length > limit && <button className="btn-soft mt-5 w-full" onClick={() => setLimit(limit + 40)}>Show older</button>}
        </>
      )}
    </>
  );
}
