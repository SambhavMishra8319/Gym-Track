import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { summarize } from "../lib/training";
import { formatDate, relativeDay } from "../lib/dates";
import { compact, volumeIn } from "../lib/units";

export function WorkoutRow({ workout: w }) {
  const { unit } = useStore();
  const s = summarize(w);
  return (
    <li>
      <Link className="row" to={`/history/${w.id}`}>
        <span className="flex h-[52px] w-[52px] shrink-0 flex-col items-center justify-center rounded-xl bg-raised" aria-hidden>
          <span className="num text-2xl leading-none">{formatDate(w.date, { day: "numeric" })}</span>
          <span className="text-[11px] text-muted">{formatDate(w.date, { month: "short" })}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-bold leading-snug">{w.name || w.exercises?.slice(0, 3).map((e) => e.name).join(", ") || "Workout"}</span>
          <span className="block truncate text-sm text-muted">{[relativeDay(w.date), `${s.sets} sets`, s.volume > 0 && `${compact(volumeIn(s.volume, unit))} ${unit}`, w.durationSec > 60 && `${Math.round(w.durationSec / 60)} min`].filter(Boolean).join(" · ")}</span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  );
}
