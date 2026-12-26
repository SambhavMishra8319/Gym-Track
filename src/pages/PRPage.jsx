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
  const [top, ...others] = rows;
  return (
    <>
      <Link to={`/exercises/${encodeURIComponent(top.name)}`} className="group mb-6 block">
        <span className="title block text-2xl group-hover:text-accenttext">{top.name}</span>
        <span className="num mt-2 block whitespace-nowrap text-[clamp(72px,25vw,150px)] leading-[0.85]">{toDisplay(top.best.weight, unit)} <span className="text-[0.4em] text-muted">{unit}</span><span className="text-[0.4em] text-muted"> × {top.best.reps}</span></span>
        <span className="mt-3 block text-muted">Your strongest lift, {formatDate(top.best.date)}{top.best.e1rm > 0 && `, est. max ${Math.round(volumeIn(top.best.e1rm, unit))} ${unit}`}</span>
      </Link>
      <p className="mb-3 text-sm text-muted">Estimated max is worked out from your best set of 15 reps or fewer. It's a guide, not a tested lift.</p>
      <ul className="list grid gap-x-10 lg:grid-cols-2">
        {others.map(({ name, best }) => (
          <li key={name}>
            <Link className="row" to={`/exercises/${encodeURIComponent(name)}`}>
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{name}</span><span className="block text-sm text-muted">{formatDate(best.date)}{best.e1rm > 0 && ` · est. max ${Math.round(volumeIn(best.e1rm, unit))} ${unit}`}</span></span>
              <span className="num shrink-0 text-2xl">{toDisplay(best.weight, unit)} {unit}<span className="text-muted"> × {best.reps}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
