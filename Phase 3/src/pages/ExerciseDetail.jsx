import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useExercises } from "../components/ExercisePicker";
import { useStore } from "../store/StoreProvider";
import { PageHeader, Section, Stat, Tabs } from "../components/ui";
import { ChartCard, Plot } from "../components/Charts";
import { bestOf, formatSet } from "../lib/training";
import { formatDate } from "../lib/dates";
import { compact, toDisplay, volumeIn } from "../lib/units";
import { normalizeExerciseName } from "../data/exerciseDatabase";

export default function ExerciseDetail() {
  const name = normalizeExerciseName(useParams().name);
  const { exercises, history } = useExercises();
  const { unit } = useStore();
  const [metric, setMetric] = useState("topWeight");
  const info = exercises.find((e) => e.name === name);
  const entry = history.get(name);
  const best = bestOf(entry);
  const sessions = entry?.sessions || [];
  const strength = (entry?.type || info?.type) === "strength";
  const fmt = (v) => (metric === "volume" ? compact(v) : String(Math.round(v * 10) / 10));
  const points = sessions.slice(-30).filter((s) => s[metric] > 0).map((s) => ({ date: s.date, value: metric === "volume" ? Math.round(volumeIn(s.volume, unit)) : Number(toDisplay(s[metric], unit)) }));
  return (
    <>
      <PageHeader title={name} sub={info ? `${info.muscleGroup} · ${info.equipment}` : undefined} back="/exercises" />
      {info?.cue && <p className="card"><b className="block">How to do it</b><span className="mt-1 block text-muted">{info.cue}</span></p>}
      {!sessions.length ? <p className="card mt-3 text-muted">You haven't logged this yet. Your records and progress will appear here once you do.</p> : (
        <>
          {strength && best.weight > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Stat label="Heaviest set" value={toDisplay(best.weight, unit)} unit={unit} note={`${best.reps} ${best.reps === 1 ? "rep" : "reps"}, ${formatDate(best.date)}`} />
              <Stat label="Estimated 1-rep max" value={best.e1rm ? Math.round(volumeIn(best.e1rm, unit)) : "–"} unit={best.e1rm ? unit : ""} note={best.e1rm ? formatDate(best.e1rmDate) : "Needs a set of 15 reps or fewer"} />
            </div>
          )}
          {strength && best.weight > 0 && (
            <Section title="Progress">
              <Tabs label="Measure" value={metric} onChange={setMetric} tabs={[["topWeight", "Top weight"], ["e1rm", "Estimated max"], ["volume", "Volume"]]} />
              {points.length > 1 ? (
                <ChartCard title={`${{ topWeight: "Heaviest set", e1rm: "Estimated 1-rep max", volume: "Total lifted" }[metric]}, ${unit}`} note="Per session" columns={["Date", unit]} rows={points.map((p) => [formatDate(p.date), fmt(p.value)]).reverse()}>
                  <Plot points={points} format={fmt} label={`${name} progress`} />
                </ChartCard>
              ) : <p className="card text-muted">Log this once more to see a trend.</p>}
            </Section>
          )}
          <Section title="Sessions">
            <ul className="space-y-3">
              {[...sessions].reverse().slice(0, 20).map((s, i) => (
                <li key={i} className="card !py-3.5">
                  <Link to={`/history/${s.workoutId}`} className="font-semibold hover:underline">{formatDate(s.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</Link>
                  <p className="mt-2 flex flex-wrap gap-2">{s.sets.map((set, j) => <span key={j} className="num rounded-lg bg-raised px-2.5 py-1">{set.warmup && <span className="text-muted">W </span>}{formatSet(set, entry.type, unit)}</span>)}</p>
                  {s.notes && <p className="mt-2 text-sm text-muted">{s.notes}</p>}
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </>
  );
}
