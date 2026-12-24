import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Droplets, Plus, Target, Trash2 } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { useSession } from "../store/SessionProvider";
import { Field, Meter, Section, Sheet, useConfirm } from "../components/ui";
import { Avatar } from "../components/Avatar";
import { WeekBarbell } from "../components/Barbell";
import { WorkoutRow } from "../components/WorkoutRow";
import { streaks, weeklyTotals } from "../lib/training";
import { addDays, formatDate, todayKey, weekStart } from "../lib/dates";
import { compact, volumeIn } from "../lib/units";
import { planForDay, planMinutes } from "../lib/plan";
import { getDailyTotals } from "../utils/nutrition";

export default function Home() {
  const { workouts, templates, settings, unit, profile, user, diet, save } = useStore();
  const { draft, start } = useSession();
  const navigate = useNavigate();
  const today = todayKey();
  const s = useMemo(() => streaks(workouts, settings.weeklyGoal), [workouts, settings.weeklyGoal]);
  const [thisWeek] = useMemo(() => weeklyTotals(workouts, 1), [workouts]);
  const plan = planForDay(today, templates, settings.program);
  const trainedToday = s.dates.has(today);
  const left = settings.weeklyGoal - s.thisWeek;
  const food = diet[today] || {};
  const totals = getDailyTotals(food.meals);
  const { targets } = settings;
  const name = (profile.displayName || user.displayName || "").split(" ")[0];
  const monday = weekStart(today);

  return (
    <>
      <header className="mb-5 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">{formatDate(today, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="title truncate text-[28px] sm:text-4xl">{name ? `Hi, ${name}` : "Your week"}</h1>
        </div>
        <Link to="/profile"><Avatar size={44} /><span className="sr-only">Profile and settings</span></Link>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <section className="card" aria-label="This week">
          <WeekBarbell done={s.thisWeek} goal={settings.weeklyGoal} />
          <div className="mt-3 flex items-end justify-between gap-3">
            <div>
              <p className="num text-4xl leading-none">{s.thisWeek}<span className="text-xl text-muted"> of {settings.weeklyGoal} days</span></p>
              <p className="mt-2 text-sm text-muted">
                {left <= 0 ? "Goal reached. Everything from here is extra." : `${left} more ${left === 1 ? "day" : "days"} to load the bar this week.`}
              </p>
            </div>
            {s.weeks > 0 && <p className="shrink-0 text-right text-sm text-muted"><span className="num block text-2xl leading-none text-ink">{s.weeks}</span>{s.weeks === 1 ? "week" : "weeks"} on goal</p>}
          </div>
          <ol className="mt-4 grid grid-cols-7 gap-1 border-t border-line pt-3">
            {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => (
              <li key={d} className="flex flex-col items-center gap-1.5 text-xs text-muted" aria-label={`${formatDate(d, { weekday: "long" })}${s.dates.has(d) ? ", trained" : ""}`}>
                <span aria-hidden>{formatDate(d, { weekday: "narrow" })}</span>
                <span className={`flex h-7 w-7 items-center justify-center rounded-full ${s.dates.has(d) ? "bg-accent text-onaccent" : d === today ? "border-2 border-muted" : "bg-raised"}`}>{s.dates.has(d) && <Check size={15} strokeWidth={3.5} aria-hidden />}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="card flex flex-col" aria-label="Today's plan">
          <p className="text-sm text-muted">{draft ? "In progress" : trainedToday ? "Trained today" : "Today"}</p>
          <h2 className="title mt-1 text-2xl">{draft ? draft.name || "Workout" : plan?.name || "Rest day"}</h2>
          <p className="mt-1 text-sm text-muted">{plan && !draft ? `${plan.focus}. About ${planMinutes(plan)} min.` : !plan && !draft ? "Nothing planned. Recover, or train anyway." : "Pick up where you left off."}</p>
          {plan && !draft && (
            <ul className="mt-4 space-y-1.5 text-sm">
              {plan.exercises.slice(0, 5).map((e, i) => <li key={i} className="flex justify-between gap-3"><span className="truncate">{e.name}</span><span className="shrink-0 tabular-nums text-muted">{e.sets?.length || 1} × {e.target || e.sets?.[0]?.reps || "–"}</span></li>)}
              {plan.exercises.length > 5 && <li className="text-muted">and {plan.exercises.length - 5} more</li>}
            </ul>
          )}
          <div className="mt-auto grid grid-cols-[1fr_auto] gap-2 pt-5">
            {draft ? <Link className="btn-primary" to="/add">Resume</Link>
              : plan ? <button className={trainedToday ? "btn-soft" : "btn-primary"} onClick={() => { start(plan); navigate("/add"); }}>Start workout</button>
              : <Link className="btn-soft" to="/add">Train anyway</Link>}
            <Link className="btn-soft" to="/templates">Plans</Link>
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Link to="/diet" className="card block transition hover:bg-raised">
          <div className="flex items-baseline justify-between"><h2 className="font-bold">Food today</h2><span className="text-sm text-muted">Goal {targets.calories.toLocaleString()} kcal</span></div>
          <p className="num mt-2 text-3xl">{totals.calories.toLocaleString()}<span className="text-lg text-muted"> kcal</span></p>
          <div className="mt-3"><Meter label="Calories" value={totals.calories} max={targets.calories} /></div>
          <p className="mt-2.5 text-sm text-muted">{Math.round(totals.protein)} of {targets.protein} g protein</p>
        </Link>
        <section className="card">
          <div className="flex items-baseline justify-between"><h2 className="font-bold">Water</h2><span className="text-sm text-muted">Goal {targets.water} L</span></div>
          <p className="num mt-2 text-3xl">{(food.water || 0).toFixed(2).replace(/0$/, "")}<span className="text-lg text-muted"> L</span></p>
          <div className="mt-3"><Meter label="Water" value={food.water || 0} max={targets.water} color="var(--c2)" /></div>
          <button className="btn-soft mt-3 !min-h-[44px] w-full text-sm" onClick={() => save("diet", { date: today, water: Math.round(((food.water || 0) + 0.25) * 100) / 100 }, today)}><Droplets size={18} aria-hidden /> Add 250 ml</button>
        </section>
      </div>

      <Goals />

      <Section title="Recent workouts" action={workouts.length > 3 && <Link to="/history" className="flex min-h-[44px] items-center text-sm font-bold text-accenttext">See all</Link>}>
        {workouts.length ? (
          <>
            <ul className="card !p-2">{workouts.slice(0, 3).map((w) => <WorkoutRow key={w.id} workout={w} />)}</ul>
            {thisWeek.volume > 0 && <p className="mt-3 text-sm text-muted">{compact(volumeIn(thisWeek.volume, unit))} {unit} lifted across {thisWeek.sets} sets this week.</p>}
          </>
        ) : <p className="card text-muted">Your first workout will show up here. Start today's plan, or an empty workout, and tick off sets as you go.</p>}
      </Section>
    </>
  );
}

function Goals() {
  const { goals, save, remove } = useStore();
  const confirm = useConfirm();
  const [form, setForm] = useState(null);
  const open = goals.filter((g) => !g.done);
  const done = goals.filter((g) => g.done);
  const submit = (e) => {
    e.preventDefault();
    save("goals", { title: form.title.trim(), description: form.description.trim(), targetDate: form.targetDate, createdAt: new Date().toISOString() });
    setForm(null);
  };
  return (
    <Section title="Goals" action={<button className="flex min-h-[44px] items-center gap-1 text-sm font-bold text-accenttext" onClick={() => setForm({ title: "", description: "", targetDate: "" })}><Plus size={18} aria-hidden /> Add goal</button>}>
      {open.length ? (
        <ul className="card !p-2">
          {open.map((g) => (
            <li key={g.id} className="flex items-center gap-2 rounded-xl px-2 py-1.5">
              <button className="icon-btn border border-line" aria-label={`Mark "${g.title}" as done`} onClick={() => save("goals", { done: true, doneAt: new Date().toISOString() }, g.id)}><Check size={18} /></button>
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{g.title}</span><span className="block truncate text-sm text-muted">{[g.description, g.targetDate && `by ${formatDate(g.targetDate)}`].filter(Boolean).join(" · ")}</span></span>
              <button className="icon-btn" aria-label={`Delete "${g.title}"`} onClick={async () => (await confirm({ title: "Delete this goal?", body: g.title, action: "Delete", danger: true })) && remove("goals", g.id)}><Trash2 size={18} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="card flex items-center gap-3 text-muted"><Target size={20} aria-hidden /> Something to aim for, like “Bench 80 kg” or “10 pull-ups”.</p>}
      {done.length > 0 && (
        <details className="mt-2">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-muted">Reached ({done.length})</summary>
          <ul className="card !p-2">
            {done.map((g) => (
              <li key={g.id} className="flex items-center gap-2 rounded-xl px-2 py-1.5">
                <button className="icon-btn !bg-accent !text-onaccent" aria-label={`Reopen "${g.title}"`} onClick={() => save("goals", { done: false, doneAt: "" }, g.id)}><Check size={18} /></button>
                <span className="min-w-0 flex-1 truncate">{g.title}</span>
                <button className="icon-btn" aria-label={`Delete "${g.title}"`} onClick={async () => (await confirm({ title: "Delete this goal?", body: g.title, action: "Delete", danger: true })) && remove("goals", g.id)}><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {form && (
        <Sheet title="New goal" onClose={() => setForm(null)}>
          <form className="space-y-4" onSubmit={submit}>
            <Field label="Goal"><input className="field" required maxLength={80} autoFocus placeholder="Bench 80 kg" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Details (optional)"><input className="field" maxLength={160} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <Field label="Target date (optional)"><input type="date" className="field" min={todayKey()} value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} /></Field>
            <button className="btn-primary w-full" disabled={!form.title.trim()}>Add goal</button>
          </form>
        </Sheet>
      )}
    </Section>
  );
}
