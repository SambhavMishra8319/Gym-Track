import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useMemo } from "react";
import { Trophy } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { useSession } from "../store/SessionProvider";
import { PageHeader, Stat, useConfirm, useToast } from "../components/ui";
import { findRecords, formatSet, outline, summarize, typeOf } from "../lib/training";
import { partners } from "../lib/superset";
import { formatDate } from "../lib/dates";
import { compact, volumeIn } from "../lib/units";
import { normalizeExerciseName } from "../data/exerciseDatabase";
import { newId } from "../utils/nutrition";

export default function WorkoutDetail() {
  const { id } = useParams();
  const { workouts, unit, remove, save } = useStore();
  const { draft, start } = useSession();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const w = workouts.find((x) => x.id === id);
  const records = useMemo(() => (w ? findRecords(w, workouts.filter((x) => x.id !== id && (x.date < w.date || (x.date === w.date && String(x.createdAt) < String(w.createdAt))))) : []), [w, workouts, id]);
  if (!w) return <Navigate to="/history" replace />;
  const s = summarize(w);

  const open = async (options) => {
    if (draft && !(await confirm({ title: "Replace the workout in progress?", body: "You have a workout open. Starting this one discards it.", action: "Replace", danger: true }))) return;
    start(options);
    navigate("/add");
  };
  const del = async () => {
    if (!(await confirm({ title: "Delete this workout?", body: "Its sets also disappear from your charts and records.", action: "Delete", danger: true }))) return;
    navigate("/history", { replace: true });
    remove("workouts", id);
    toast("Workout deleted.");
  };
  const asPlan = () => {
    save("templates", { name: w.name || `Plan from ${formatDate(w.date, { day: "numeric", month: "short" })}`, type: "Custom", focus: "Saved from a workout", createdAt: new Date().toISOString(), exercises: w.exercises.map((e) => ({ name: e.name, type: typeOf(e), muscleGroup: e.muscleGroup || "", target: String(e.target || e.sets[0]?.reps || ""), ...(e.superset ? { superset: e.superset } : {}), sets: e.sets.map(outline) })) }, newId());
    toast("Saved to your plans.");
  };

  return (
    <>
      <PageHeader title={w.name || "Workout"} sub={formatDate(w.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} back="/history" />
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Sets" value={s.sets} />
        <Stat label="Lifted" value={s.volume ? compact(volumeIn(s.volume, unit)) : "–"} unit={s.volume ? unit : ""} />
        <Stat label="Time" value={w.durationSec > 60 ? Math.round(w.durationSec / 60) : "–"} unit={w.durationSec > 60 ? "min" : ""} />
      </div>
      {w.notes && <p className="card mt-3">{w.notes}</p>}
      <div className="mt-7 grid gap-3 md:grid-cols-2">
        {(w.exercises || []).map((ex, i) => {
          const withNames = partners(w.exercises, ex).map((e) => e.name).join(" + ");
          const record = records.find((r) => r.name === normalizeExerciseName(ex.name));
          return (
            <section key={i} className="card">
              <h2 className="title text-lg"><Link className="hover:underline" to={`/exercises/${encodeURIComponent(normalizeExerciseName(ex.name))}`}>{ex.name}</Link></h2>
              {withNames && <p className="mt-1 text-sm font-semibold text-accenttext">Superset with {withNames}</p>}
              {record && <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-accenttext"><Trophy size={15} aria-hidden /> {record.kind === "weight" ? "Heaviest at the time" : "Best estimated max at the time"}</p>}
              <ol className="mt-3 space-y-2">
                {(ex.sets || []).map((set, j) => <li key={j} className="flex gap-4"><span className="w-5 shrink-0 text-muted">{set.warmup ? <abbr title="Warm-up" className="no-underline">W</abbr> : j + 1}</span><span className="num text-2xl leading-6">{formatSet(set, typeOf(ex), unit)}</span></li>)}
              </ol>
              {ex.notes && <p className="mt-3 border-t border-line pt-3 text-sm text-muted">{ex.notes}</p>}
            </section>
          );
        })}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button className="btn-primary" onClick={() => open({ name: w.name, exercises: w.exercises })}>Do it again</button>
        <button className="btn-soft" onClick={() => open({ workout: w })}>Edit</button>
        <button className="btn-soft" onClick={asPlan}>Save as plan</button>
        <button className="btn-bad" onClick={del}>Delete</button>
      </div>
    </>
  );
}
