import { Link } from "react-router-dom";
import { Trophy } from "lucide-react";
import { useExercises } from "../components/ExercisePicker";
import { useStore } from "../store/StoreProvider";
import { Empty } from "../components/ui";
import { bestOf } from "../lib/training";
import { formatDate } from "../lib/dates";
import { toDisplay, volumeIn } from "../lib/units";

export default function Records() {
  const { history } = useExercises();
  const { unit } = useStore();
  const rows = [...history.values()].filter((h) => h.type === "strength").map((h) => ({ ...h, best: bestOf(h) })).filter((h) => h.best.weight > 0).sort((a, b) => b.best.e1rm - a.best.e1rm || b.best.weight - a.best.weight);
  if (!rows.length) return <Empty icon={Trophy} title="No records yet" body="Log a set with weight and your best lifts are tracked automatically." />;
  return (
    <>
      <p className="mb-3 text-sm text-muted">Estimated max is worked out from your best set of 15 reps or fewer. It's a guide, not a tested lift.</p>
      <ul className="card grid !p-2 lg:grid-cols-2">
        {rows.map(({ name, best }) => (
          <li key={name}>
            <Link className="row" to={`/exercises/${encodeURIComponent(name)}`}>
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{name}</span><span className="block text-sm text-muted">{formatDate(best.date)}{best.e1rm > 0 && ` · est. max ${Math.round(volumeIn(best.e1rm, unit))} ${unit}`}</span></span>
              <span className="num shrink-0 text-xl">{toDisplay(best.weight, unit)} {unit}<span className="text-muted"> × {best.reps}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
