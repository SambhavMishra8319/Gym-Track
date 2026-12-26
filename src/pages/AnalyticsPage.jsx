import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { Choice, Empty, Stat } from "../components/ui";
import { BarList, ChartCard, Plot } from "../components/Charts";
import { muscleSets, weeklyTotals } from "../lib/training";
import { formatDate } from "../lib/dates";
import { compact, volumeIn } from "../lib/units";

export default function Training() {
  const { workouts, unit, settings } = useStore();
  const [weeks, setWeeks] = useState(8);
  const rows = useMemo(() => weeklyTotals(workouts, weeks), [workouts, weeks]);
  const muscles = useMemo(() => muscleSets(workouts, rows[0].week), [workouts, rows]);
  if (!workouts.length) return <Empty icon={LineChart} title="No data yet" body="Finish a workout and your volume, muscle balance and weekly rhythm show up here."><Link className="btn-primary" to="/add">Start a workout</Link></Empty>;

  const volume = rows.map((r) => ({ date: r.week, value: Math.round(volumeIn(r.volume, unit)) }));
  const days = rows.map((r) => ({ date: r.week, value: r.days }));
  const total = (key) => rows.reduce((s, r) => s + r[key], 0);
  const week = (d) => `Week of ${formatDate(d, { day: "numeric", month: "short" })}`;
  return (
    <div className="space-y-4">
      <Choice label="Time range" className="grid grid-cols-3 gap-2" value={weeks} onChange={setWeeks} options={[[4, "4 weeks"], [8, "8 weeks"], [26, "6 months"]]} />
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 py-3 sm:grid-cols-4">
        <Stat label="Training days" value={total("days")} />
        <Stat label="Days a week" value={(total("days") / weeks).toFixed(1)} />
        <Stat label="Sets" value={total("sets").toLocaleString()} />
        <Stat label="Lifted" value={compact(volumeIn(total("volume"), unit))} unit={unit} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title={`Weight lifted per week, ${unit}`} note="Weight × reps, all sets" columns={["Week", unit]} rows={volume.map((p) => [week(p.date), p.value.toLocaleString()]).reverse()}>
          <Plot kind="bar" points={volume} format={compact} label="Weight lifted per week" />
        </ChartCard>
        <ChartCard title="Training days per week" note={`Dashed line: your goal of ${settings.weeklyGoal}`} columns={["Week", "Days"]} rows={days.map((p) => [week(p.date), p.value]).reverse()}>
          <Plot kind="bar" points={days} target={settings.weeklyGoal} label="Training days per week" />
        </ChartCard>
      </div>
      <ChartCard title="Sets per muscle group" note={`Last ${weeks === 26 ? "6 months" : `${weeks} weeks`}`} columns={["Muscle group", "Sets", "Per week"]} rows={muscles.map((m) => [m.name, m.sets, (m.sets / weeks).toFixed(1)])}>
        {muscles.length ? <BarList unit="sets" rows={muscles.map((m) => ({ name: m.name, value: m.sets }))} /> : <p className="text-muted">Nothing logged in this period.</p>}
      </ChartCard>
    </div>
  );
}
