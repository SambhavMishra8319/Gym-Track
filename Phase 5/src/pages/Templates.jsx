import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUp, Check, Copy, Link2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { useSession } from "../store/SessionProvider";
import { Field, PageHeader, Section, Sheet, useConfirm, useToast } from "../components/ui";
import { ExercisePicker } from "../components/ExercisePicker";
import { PROGRAMS, workoutPlans } from "../data/workoutPlans";
import { DAYS, planMinutes } from "../lib/plan";
import { outline, typeOf } from "../lib/training";
import { blocksOf, moveExercise, tidy, toggleLink } from "../lib/superset";
import { newId } from "../utils/nutrition";

const targetOf = (e) => e.target || e.sets?.[0]?.reps || e.sets?.[0]?.duration || e.sets?.[0]?.time || "";
const UNIT = { strength: "reps", duration: "sec", cardio: "min", carry: "m" };

export default function Templates() {
  const { templates, settings, saveSettings, save, remove } = useStore();
  const { draft, start } = useSession();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const [program, setProgram] = useState(settings.program);
  const [view, setView] = useState(null);
  const [edit, setEdit] = useState(null);
  const current = PROGRAMS.find((p) => p.id === program) || PROGRAMS[0];
  const list = workoutPlans.filter((p) => p.program === current.id).sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7));

  const begin = async (plan) => {
    if (draft && !(await confirm({ title: "Replace the workout in progress?", body: "Starting this plan discards the one you have open.", action: "Replace", danger: true }))) return;
    start(plan);
    navigate("/add");
  };
  const toEditable = (plan, asCopy) => ({
    id: asCopy ? undefined : plan.id,
    name: asCopy ? `${plan.name} (mine)` : plan.name,
    day: plan.day ?? "",
    exercises: plan.exercises.map((e, i) => ({ key: i, name: e.name, type: typeOf(e), muscleGroup: e.muscleGroup || "", sets: e.sets?.length || 1, target: String(targetOf(e)), outlines: (e.sets || []).map(outline), ...(e.superset ? { superset: e.superset } : {}) })),
  });
  const store = (plan) => {
    const { id, ...rest } = plan;
    save("templates", { ...rest, type: "Custom", focus: "Your plan", createdAt: templates.find((t) => t.id === id)?.createdAt || new Date().toISOString() }, id);
    setEdit(null);
    setView(null);
    toast("Plan saved.");
  };

  return (
    <>
      <PageHeader title="Plans" plate={20} sub="Follow a program, or build your own." />

      <Section title="Your plans" className="!mt-0" action={<button className="flex min-h-[44px] items-center gap-1 text-sm font-bold text-accenttext" onClick={() => setEdit({ name: "", day: "", exercises: [] })}><Plus size={18} aria-hidden /> New plan</button>}>
        {templates.length ? (
          <ul className="list grid gap-x-10 sm:grid-cols-2">{templates.map((p) => <li key={p.id}><PlanCard plan={p} onOpen={() => setView({ ...p, own: true })} /></li>)}</ul>
        ) : <p className="text-muted">Make a plan from scratch, or open one below and copy it to change anything.</p>}
      </Section>

      <Section title="Programs">
        <div className="scroller" role="group" aria-label="Program">
          {PROGRAMS.map((p) => <button key={p.id} className="chip" aria-pressed={current.id === p.id} onClick={() => setProgram(p.id)}>{p.name}{settings.program === p.id && <Check size={15} aria-label="Active" />}</button>)}
        </div>
        <div className="mb-3 mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-lg text-muted">{current.about} {current.level}, {current.days} days a week.</p>
          {settings.program === current.id ? <p className="text-sm font-semibold text-accenttext">This is your program</p>
            : <button className="btn-soft !min-h-[44px] text-sm" onClick={() => { saveSettings({ program: current.id, weeklyGoal: current.days }); toast(`${current.name} is now your program. Weekly goal: ${current.days} days.`); }}>Follow this program</button>}
        </div>
        <ul className="list grid gap-x-10 sm:grid-cols-2">{list.map((p) => <li key={p.id}><PlanCard plan={p} onOpen={() => setView(p)} /></li>)}</ul>
      </Section>

      {view && !edit && (
        <Sheet title={view.name} onClose={() => setView(null)}>
          <p className="-mt-2 mb-4 text-muted">{view.focus}. About {planMinutes(view)} min.</p>
          <ol className="divide-y divide-line">
            {blocksOf(view.exercises).flatMap((block) => block.map((e, n) => [e, block.length > 1 && n === 0])).map(([e, first], i) => (
              <li key={i} className="flex items-baseline justify-between gap-3 py-2.5"><span className="font-semibold">{first && <span className="block text-sm text-accenttext">Superset</span>}{e.superset && <span className="text-accenttext" aria-hidden>+ </span>}{e.name}</span><span className="num shrink-0 text-lg text-muted">{e.sets?.length || 1} × {targetOf(e) || "–"} <span className="text-sm">{UNIT[typeOf(e)]}</span></span></li>
            ))}
          </ol>
          <div className="mt-5 flex gap-2">
            <button className="btn-primary flex-1" onClick={() => begin(view)}>Start workout</button>
            {view.own ? (
              <>
                <button className="btn-soft !px-4" aria-label="Edit plan" onClick={() => setEdit(toEditable(view))}><Pencil size={20} /></button>
                <button className="btn-bad !px-4" aria-label="Delete plan" onClick={async () => { if (await confirm({ title: "Delete this plan?", body: "Workouts you logged with it stay.", action: "Delete", danger: true })) { remove("templates", view.id); setView(null); } }}><Trash2 size={20} /></button>
              </>
            ) : <button className="btn-soft" onClick={() => setEdit(toEditable(view, true))}><Copy size={18} aria-hidden /> Copy and edit</button>}
          </div>
        </Sheet>
      )}
      {edit && <PlanEditor initial={edit} onSave={store} onClose={() => setEdit(null)} />}
    </>
  );
}

const PlanCard = ({ plan, onOpen }) => (
  <button className="group flex w-full items-center gap-4 py-4 text-left" onClick={onOpen}>
    <span className="min-w-0 flex-1">
      <span className="text-sm font-bold text-accenttext">{Number.isInteger(plan.day) ? DAYS[plan.day] : "Any day"}</span>
      <span className="title mt-1 block text-[22px] group-hover:text-accenttext">{plan.name}</span>
      <span className="mt-1.5 block text-sm text-muted">{plan.exercises.length} exercises, about {planMinutes(plan)} min</span>
    </span>
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-onaccent transition group-active:scale-90" aria-hidden><ArrowRight size={20} /></span>
  </button>
);

function PlanEditor({ initial, onSave, onClose }) {
  const [plan, setPlan] = useState(initial);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState("");
  const set = (i, patch) => setPlan({ ...plan, exercises: plan.exercises.map((e, j) => (i === j ? { ...e, ...patch } : e)) });
  const move = (i, by) => setPlan({ ...plan, exercises: moveExercise(plan.exercises, plan.exercises[i], by) });
  const linked = (i) => Boolean(plan.exercises[i].superset) && plan.exercises[i].superset === plan.exercises[i + 1]?.superset;
  const submit = (e) => {
    e.preventDefault();
    if (!plan.name.trim()) return setError("Give the plan a name.");
    if (!plan.exercises.length) return setError("Add at least one exercise.");
    onSave({
      id: plan.id,
      name: plan.name.trim(),
      day: plan.day === "" ? null : Number(plan.day),
      exercises: plan.exercises.map(({ name, type, muscleGroup, sets, target, outlines, superset }) => ({ name, type, muscleGroup, target: target.trim(), ...(superset ? { superset } : {}), sets: Array.from({ length: Math.min(12, Math.max(1, Number(sets) || 1)) }, (_, i) => outlines?.[i] || {}) })),
    });
  };
  return (
    <>
      <Sheet title={plan.id ? "Edit plan" : "New plan"} onClose={onClose}>
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Name"><input className="field" maxLength={60} placeholder="Push day" value={plan.name} onChange={(e) => setPlan({ ...plan, name: e.target.value })} /></Field>
          <Field label="Suggest it on"><select className="field" value={plan.day ?? ""} onChange={(e) => setPlan({ ...plan, day: e.target.value })}><option value="">Any day</option>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Field>
          <ul className="space-y-2">
            {plan.exercises.map((e, i) => (
              <li key={e.key} className="rounded-2xl bg-raised p-3">
                <div className="flex items-center"><span className="min-w-0 flex-1 truncate font-semibold">{e.name}</span>
                  <button type="button" className="icon-btn !h-10 !w-10" disabled={i === 0} aria-label={`Move ${e.name} up`} onClick={() => move(i, -1)}><ArrowUp size={18} /></button>
                  <button type="button" className="icon-btn !h-10 !w-10" disabled={i === plan.exercises.length - 1} aria-label={`Move ${e.name} down`} onClick={() => move(i, 1)}><ArrowDown size={18} /></button>
                  <button type="button" className="icon-btn !h-10 !w-10" aria-label={`Remove ${e.name}`} onClick={() => setPlan({ ...plan, exercises: tidy(plan.exercises.filter((_, j) => j !== i)) })}><X size={18} /></button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="text-sm text-muted">Sets<input inputMode="numeric" className="field num mt-1 text-lg" value={e.sets} onChange={(ev) => set(i, { sets: ev.target.value.replace(/\D/g, "").slice(0, 2) })} /></label>
                  <label className="text-sm text-muted">Target {UNIT[e.type]}<input className="field num mt-1 text-lg" maxLength={8} placeholder="8" value={e.target} onChange={(ev) => set(i, { target: ev.target.value })} /></label>
                </div>
                {i < plan.exercises.length - 1 && (
                  <button type="button" className={`mt-2 flex min-h-[44px] items-center gap-1.5 text-sm font-bold ${linked(i) ? "text-accenttext" : "text-muted"}`} aria-pressed={linked(i)} aria-label={`Superset ${e.name} with ${plan.exercises[i + 1].name}`}
                    onClick={() => setPlan({ ...plan, exercises: toggleLink(plan.exercises, i, newId()) })}><Link2 size={18} aria-hidden /> {linked(i) ? "Superset with the next one" : "Make a superset with the next one"}</button>
                )}
              </li>
            ))}
          </ul>
          <button type="button" className="btn-soft w-full" onClick={() => setPicking(true)}><Plus size={20} aria-hidden /> Add exercise</button>
          {error && <p role="alert" className="text-sm text-bad">{error}</p>}
          <button className="btn-primary w-full">Save plan</button>
        </form>
      </Sheet>
      {picking && <ExercisePicker onClose={() => setPicking(false)} onPick={(e) => { setPlan({ ...plan, exercises: [...plan.exercises, { key: `${Date.now()}`, name: e.name, type: typeOf(e), muscleGroup: e.muscleGroup, sets: 3, target: e.type === "strength" ? "10" : e.type === "cardio" ? "15" : "30" }] }); setPicking(false); setError(""); }} />}
    </>
  );
}
