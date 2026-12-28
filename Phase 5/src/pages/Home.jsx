import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, Plus, Target, Trash2 } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { useSession } from "../store/SessionProvider";
import { Count, Field, FloodBackground, Rise, Section, Sheet, Tank, useConfirm } from "../components/ui";
import { Avatar } from "../components/Avatar";
import { WeekRack } from "../components/Barbell";
import { WorkoutRow } from "../components/WorkoutRow";
import { formatSet, parseWeight, streaks, summarize, typeOf, weeklyTotals } from "../lib/training";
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
  const [weeksBack, setWeeksBack] = useState(0);
  const [turn, setTurn] = useState(0); // which way the plates slide in
  const [picked, setPicked] = useState(null);
  const monday = addDays(weekStart(today), -7 * weeksBack);
  const go = (by) => { setWeeksBack((n) => Math.max(0, n + by)); setTurn(-by); setPicked(null); };
  const rack = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((date) => {
    const done = workouts.filter((w) => w.date === date);
    return { date, id: done[0]?.id, workout: done[0], name: done[0]?.name || done[0]?.exercises?.[0]?.name || "Workout", volume: done.reduce((sum, w) => sum + summarize(w).volume, 0) };
  }), [workouts, monday]);
  const days = rack.filter((d) => d.id).length;
  const lifted = rack.reduce((sum, d) => sum + d.volume, 0);
  const peek = rack.find((d) => d.date === picked)?.workout;

  return (
    <>
      <header className="mb-6 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="display truncate pb-1 !text-[clamp(38px,11vw,72px)]"><Rise text={name ? `Hi, ${name}` : "Your week"} /></h1>
          <p className="mt-1 font-semibold text-muted">{formatDate(today, { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <Link to="/profile"><Avatar size={48} /><span className="sr-only">Profile and settings</span></Link>
      </header>

      <section aria-label="This week">
        <WeekRack days={rack} today={today} turn={turn} picked={picked} onPick={setPicked} onBack={() => go(1)} onNext={weeksBack ? () => go(-1) : undefined}
          label={weeksBack === 0 ? "This week" : weeksBack === 1 ? "Last week" : `${formatDate(monday, { day: "numeric", month: "short" })} to ${formatDate(addDays(monday, 6), { day: "numeric", month: "short" })}`} />
        {peek ? <PeekWorkout key={peek.id} workout={peek} /> : (
        <div key={monday} className="peek min-h-[132px]">
        <div className="mt-6 flex items-end justify-between gap-4">
          <p className="num text-7xl leading-[0.8]">{days}<span className="text-3xl text-muted"> of {settings.weeklyGoal} days</span></p>
          {weeksBack === 0 && s.weeks > 0 && <p className="shrink-0 text-right text-sm leading-tight text-muted"><span className="num block text-3xl leading-none text-ink">{s.weeks}</span>{s.weeks === 1 ? "week" : "weeks"} on goal</p>}
        </div>
        <p className="mt-4 text-muted">{weeksBack ? (days ? `${compact(volumeIn(lifted, unit))} ${unit} lifted that week.` : "Nothing logged that week.") : left <= 0 ? "Goal reached. Everything from here is extra." : `${left} more ${left === 1 ? "plate" : "plates"} to load the bar this week.`}</p>
        </div>
        )}
      </section>

      <section className="flood flood-grow mt-10 py-10" aria-label="Today's plan">
        <FloodBackground plate={15} />
        <p className="font-bold">{draft ? "In progress" : trainedToday ? "Trained today" : "Today"}</p>
        <h2 className="display mt-2 !text-[clamp(34px,10vw,72px)]">{draft ? draft.name || "Workout" : plan?.name || "Rest day"}</h2>
        <p className="mt-3 max-w-[34ch] font-semibold leading-snug">{plan && !draft ? `${plan.focus}. About ${planMinutes(plan)} min.` : !plan && !draft ? "Nothing planned. Recover, or train anyway." : "Pick up where you left off."}</p>
        {plan && !draft && (
          <ul className="mt-5 max-w-xl font-semibold">
            {plan.exercises.slice(0, 5).map((e, i) => <li key={i} className="flex items-baseline justify-between gap-3 border-t border-onflood/25 py-1.5"><span className="truncate">{e.name}</span><span className="num shrink-0 text-xl">{e.sets?.length || 1} × {e.target || e.sets?.[0]?.reps || "–"}</span></li>)}
            {plan.exercises.length > 5 && <li className="border-t border-onflood/25 pt-2">and {plan.exercises.length - 5} more</li>}
          </ul>
        )}
        <div className="mt-6 grid max-w-xl grid-cols-[1fr_auto] gap-2">
          {draft ? <Link className="btn min-h-[58px] bg-onflood text-lg text-flood" to="/add">Resume</Link>
            : plan ? <button className="btn min-h-[58px] bg-onflood text-lg text-flood" onClick={() => { start(plan); navigate("/add"); }}>Start workout</button>
            : <Link className="btn min-h-[58px] bg-onflood text-lg text-flood" to="/add">Train anyway</Link>}
          <Link className="btn border-2 border-onflood" to="/templates">Plans</Link>
        </div>
      </section>

      <Ticker />

      <div className="reveal mt-8 grid grid-cols-2 gap-3">
        <Link to="/diet" className="grid rounded-card transition active:scale-[0.98]">
          <Tank label="Food today" fill="food" value={<Count value={totals.calories} />} unit="kcal" now={totals.calories} max={targets.calories} note={`of ${targets.calories.toLocaleString()}`}>
            <p className="text-sm font-semibold">{Math.round(totals.protein)} of {targets.protein} g protein</p>
          </Tank>
        </Link>
        <Tank label="Water" fill="water" value={<Count value={food.water || 0} format={(v) => v.toFixed(2).replace(/0$/, "")} />} unit="L" now={food.water || 0} max={targets.water} note={`of ${targets.water} L`}>
          <button className="btn w-full !min-h-[44px] whitespace-nowrap bg-ink !px-2 text-sm text-bg" onClick={() => save("diet", { date: today, water: Math.round(((food.water || 0) + 0.25) * 100) / 100 }, today)}><Plus size={18} aria-hidden /> Add 250 ml</button>
        </Tank>
      </div>

      <Goals />

      <Section title="Recent workouts" action={workouts.length > 3 && <Link to="/history" className="flex min-h-[44px] items-center text-sm font-bold text-accenttext">See all</Link>}>
        {workouts.length ? (
          <>
            <ul className="list">{workouts.slice(0, 3).map((w) => <WorkoutRow key={w.id} workout={w} />)}</ul>
            {thisWeek.volume > 0 && <p className="mt-3 text-sm text-muted">{compact(volumeIn(thisWeek.volume, unit))} {unit} lifted across {thisWeek.sets} sets this week.</p>}
          </>
        ) : <p className="text-muted">Your first workout will show up here. Start today's plan, or an empty workout, and tick off sets as you go.</p>}
      </Section>
    </>
  );
}

/** Everything lifted so far in one long line that passes by as the page scrolls. */
function Ticker() {
  const { workouts, unit } = useStore();
  const facts = useMemo(() => {
    const all = workouts.map(summarize);
    const sum = (k) => all.reduce((n, s) => n + s[k], 0);
    return [`${workouts.length} ${workouts.length === 1 ? "workout" : "workouts"}`, `${compact(volumeIn(sum("volume"), unit))} ${unit} lifted`, `${sum("sets").toLocaleString()} sets`, `${sum("reps").toLocaleString()} reps`];
  }, [workouts, unit]);
  if (workouts.length < 3) return null;
  return (
    <div className="-mx-4 mt-10 overflow-clip pb-2 sm:-mx-6">
      <p className="ticker display flex w-max gap-x-[0.6em] whitespace-nowrap pl-4 !text-[clamp(46px,13vw,96px)]">
        {facts.map((f, i) => <span key={f} className={i % 2 ? "text-accenttext" : ""}>{f}</span>)}
      </p>
    </div>
  );
}

/** What was on the plate you pulled out. */
function PeekWorkout({ workout: w }) {
  const { unit } = useStore();
  const s = summarize(w);
  return (
    <div className="peek mt-5 min-h-[132px]">
      <h2 className="title text-2xl">{w.name || "Workout"}</h2>
      <p className="mt-1.5 text-sm text-muted">{[formatDate(w.date, { weekday: "long", day: "numeric", month: "short" }), w.durationSec > 60 && `${Math.round(w.durationSec / 60)} min`, s.volume > 0 && `${compact(volumeIn(s.volume, unit))} ${unit}`].filter(Boolean).join(" · ")}</p>
      <ul className="mt-3 text-sm font-semibold">
        {(w.exercises || []).slice(0, 4).map((e, i) => {
          const best = [...(e.sets || [])].filter((x) => !x.warmup).sort((a, b) => parseWeight(b.weight) - parseWeight(a.weight))[0];
          return <li key={i} className="flex items-baseline justify-between gap-3 border-t border-line py-1.5"><span className="truncate">{e.name}</span><span className="num shrink-0 text-lg">{best ? formatSet({ ...best, drops: undefined }, typeOf(e), unit) : "–"}</span></li>;
        })}
      </ul>
      <Link className="btn-soft mt-3 w-full" to={`/history/${w.id}`}>Open workout <ArrowRight size={18} aria-hidden /></Link>
    </div>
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
        <ul className="list">
          {open.map((g) => (
            <li key={g.id} className="flex items-center gap-3 py-2.5">
              <button className="icon-btn border border-line" aria-label={`Mark "${g.title}" as done`} onClick={() => save("goals", { done: true, doneAt: new Date().toISOString() }, g.id)}><Check size={18} /></button>
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{g.title}</span><span className="block truncate text-sm text-muted">{[g.description, g.targetDate && `by ${formatDate(g.targetDate)}`].filter(Boolean).join(" · ")}</span></span>
              <button className="icon-btn" aria-label={`Delete "${g.title}"`} onClick={async () => (await confirm({ title: "Delete this goal?", body: g.title, action: "Delete", danger: true })) && remove("goals", g.id)}><Trash2 size={18} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="flex items-center gap-3 text-muted"><Target size={20} aria-hidden /> Something to aim for, like “Bench 80 kg” or “10 pull-ups”.</p>}
      {done.length > 0 && (
        <details className="mt-2">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-muted">Reached ({done.length})</summary>
          <ul className="list">
            {done.map((g) => (
              <li key={g.id} className="flex items-center gap-3 py-2.5">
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
