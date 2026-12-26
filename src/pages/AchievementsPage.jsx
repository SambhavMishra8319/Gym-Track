import { useMemo } from "react";
import { Lock, Medal } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { Meter, Section, Stat } from "../components/ui";
import StreakCalendar from "./StreakCalendar";
import { achievements, streaks } from "../lib/training";
import { compact, volumeIn } from "../lib/units";

export default function Streaks() {
  const { workouts, settings, unit } = useStore();
  const s = useMemo(() => streaks(workouts, settings.weeklyGoal), [workouts, settings.weeklyGoal]);
  const badges = useMemo(() => achievements(workouts, settings.weeklyGoal), [workouts, settings.weeklyGoal]);
  const groups = [...new Set(badges.map((b) => b.group))];
  const show = (v, u) => (u === "kg" ? `${compact(volumeIn(v, unit))} ${unit}` : `${v.toLocaleString()} ${v === 1 ? u.replace(/^(\w+)s\b/, "$1") : u}`);
  return (
    <>
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
        <Stat label="Weeks on goal" value={s.weeks} note={`Best: ${s.longestWeeks}`} />
        <Stat label="Days in a row" value={s.current} note={`Best: ${s.longest}`} />
        <Stat label="Training days" value={s.days} />
        <Stat label="Badges" value={badges.filter((b) => b.done).length} note={`of ${badges.length}`} />
      </div>
      <p className="mt-3 text-sm text-muted">A week counts when you reach your goal of {settings.weeklyGoal} days, so rest days never break it.</p>
      <div className="mt-6"><StreakCalendar dates={s.dates} /></div>
      {groups.map((g) => {
        const list = badges.filter((b) => b.group === g);
        const next = list.find((b) => !b.done);
        return (
          <Section key={g} title={g}>
            <div>
              <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
                {list.map((b) => (
                  <li key={b.id} className={`flex items-center gap-3 ${b.done ? "" : "text-muted"}`}>
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${b.done ? "bg-accent text-onaccent" : "bg-raised"}`}>{b.done ? <Medal size={20} aria-label="Earned" /> : <Lock size={16} aria-label="Locked" />}</span>
                    <span className="min-w-0"><span className="block text-sm font-semibold leading-tight">{b.name}</span><span className="block text-xs text-muted">{show(b.goal, b.unit)}</span></span>
                  </li>
                ))}
              </ul>
              {next && <div className="mt-5"><p className="mb-2 text-sm text-muted">Next: {next.name}, {show(next.value, next.unit)} of {show(next.goal, next.unit)}</p><Meter label={next.name} value={next.value} max={next.goal} /></div>}
            </div>
          </Section>
        );
      })}
    </>
  );
}
