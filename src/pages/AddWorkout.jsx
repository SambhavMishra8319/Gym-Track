import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUp, Calculator, Check, ChevronDown, LineChart, Minus, MoreHorizontal, Plus, Repeat, RotateCcw, Trash2, Trophy } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { useSession } from "../store/SessionProvider";
import { Count, Field, FloodBackground, PageHeader, Section, Sheet, useConfirm, useToast } from "../components/ui";
import { ExercisePicker } from "../components/ExercisePicker";
import { PlateCalculator } from "../components/PlateCalculator";
import { RecordBurst } from "../components/RecordBurst";
import { SideLoad } from "../components/Barbell";
import { bestOf, buildHistory, FIELDS, findRecords, formatSet, hasValues, recordKind, suggestNext, summarize } from "../lib/training";
import { clock, relativeDay, todayKey } from "../lib/dates";
import { compact, PLATES, platesFor, toDisplay, toKg, volumeIn } from "../lib/units";
import { findExercise, normalizeExerciseName } from "../data/exerciseDatabase";
import { planForDay, planMinutes } from "../lib/plan";
import { setSection } from "../lib/look";
import { newId } from "../utils/nutrition";
import { buzz, keepAwake, primeSound, shareText } from "../native";

const LABELS = { weight: null, reps: "Reps", distance: { cardio: "Km", carry: "Metres" }, time: "Min", duration: "Sec" };
const labelOf = (field, type, unit) => (field === "weight" ? unit : typeof LABELS[field] === "object" ? LABELS[field][type] : LABELS[field]);
/** The one field a plan target such as "8" or "60" refers to. */
const TARGET_FIELD = { strength: "reps", duration: "duration", cardio: "time", carry: "distance" };

export default function AddWorkout() {
  const { draft } = useSession();
  const [finished, setFinished] = useState(null);
  if (finished) return <Finished workout={finished} />;
  return draft ? <LiveWorkout onFinished={setFinished} /> : <StartScreen />;
}

/* ---------- Before: choose what to do ---------- */
function StartScreen() {
  const { workouts, templates, settings } = useStore();
  const { start } = useSession();
  const today = planForDay(todayKey(), templates, settings.program);
  return (
    <>
      <PageHeader title="Train" plate={15} sub="Pick a workout. You can change anything as you go." />
      <div className="space-y-3">
        {today && (
          <button className="flex w-full items-center gap-4 rounded-card bg-accent p-5 text-left text-onaccent transition active:scale-[0.98]" onClick={() => start(today)}>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Today's plan</span>
              <span className="title mt-1 block text-[28px]">{today.name}</span>
              <span className="mt-2 block text-sm font-semibold">{today.exercises.length} exercises, about {planMinutes(today)} min</span>
            </span>
            <span className="btn !min-h-[56px] bg-onaccent text-accent">Start</span>
          </button>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <button className="btn-soft" onClick={() => start()}><Plus size={20} aria-hidden /> Empty workout</button>
          <Link className="btn-soft" to="/templates">Choose another plan</Link>
        </div>
      </div>
      {workouts.length > 0 && (
        <Section title="Do it again">
          <ul className="list">
            {workouts.slice(0, 5).map((w) => (
              <li key={w.id}>
                <button className="row" onClick={() => start({ name: w.name, exercises: w.exercises })}>
                  <RotateCcw size={18} className="text-muted" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{w.name || w.exercises?.map((e) => e.name).join(", ") || "Workout"}</span>
                    <span className="block text-sm text-muted">{relativeDay(w.date)} · {w.exercises?.length || 0} exercises</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

/* ---------- During ---------- */
function Elapsed({ since }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="num text-[40px] leading-none" role="timer" aria-label="Workout time">{clock((now - since) / 1000)}</span>;
}

function LiveWorkout({ onFinished }) {
  const { draft, patch, patchExercise, makeExercise, startRest, result, finish, discard } = useSession();
  const { workouts, unit, settings } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();
  const [picker, setPicker] = useState(null); // "add" or the id of the exercise being swapped
  const [menu, setMenu] = useState(null);
  const [plates, setPlates] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [record, setRecord] = useState(null);
  useEffect(() => {
    if (!record) return;
    const t = setTimeout(() => setRecord(null), 2100);
    return () => clearTimeout(t);
  }, [record]);
  const editing = Boolean(draft.editing);
  useEffect(() => (settings.keepAwake && !editing ? keepAwake() : undefined), [settings.keepAwake, editing]);

  const history = useMemo(() => buildHistory(workouts.filter((w) => w.id !== draft.editing?.id)), [workouts, draft.editing?.id]);
  const allSets = draft.exercises.flatMap((ex) => ex.sets.map((s) => ({ ...s, type: ex.type })));
  const doneCount = allSets.filter((s) => s.done).length;
  const unticked = allSets.filter((s) => !s.done && hasValues(s, s.type)).length;

  const current = draft.exercises.find((ex) => ex.sets.some((s) => !s.done))?.id;

  const setExercises = (exercises) => patch({ exercises });
  const move = (id, by) => {
    const next = [...draft.exercises];
    const i = next.findIndex((e) => e.id === id);
    const [ex] = next.splice(i, 1);
    next.splice(Math.max(0, i + by), 0, ex);
    setExercises(next);
    setMenu(null);
  };
  const pick = (chosen) => {
    if (picker === "add") {
      const previous = history.get(chosen.name)?.sessions.at(-1);
      setExercises([...draft.exercises, makeExercise({ ...chosen, sets: Array.from({ length: Math.min(6, previous?.sets.length || 3) }, () => ({})) })]);
    } else {
      setExercises(draft.exercises.map((e) => (e.id === picker ? { ...makeExercise({ ...chosen, target: e.type === chosen.type ? e.target : "", sets: e.sets.map(() => ({})) }), id: e.id } : e)));
    }
    setPicker(null);
  };

  const tick = (ex, index, hints) => {
    const set = ex.sets[index];
    if (set.done) return patchExercise(ex.id, (e) => ({ sets: e.sets.map((s, i) => (i === index ? { ...s, done: false } : s)) }));
    // Ticking an empty row accepts the greyed-out numbers in it.
    const filled = Object.fromEntries(FIELDS[ex.type].map((f) => [f, set[f] !== "" ? set[f] : hints[f] || ""]));
    if (!hasValues(filled, ex.type)) return toast(`Enter ${ex.type === "strength" ? "your reps" : "a value"} first.`, "bad");
    if (ex.type === "strength" && !filled.reps) return toast("Enter your reps first.", "bad");
    patchExercise(ex.id, (e) => ({ sets: e.sets.map((s, i) => (i === index ? { ...s, ...filled, done: true } : s)) }));
    primeSound();
    const kg = toKg(filled.weight, unit);
    const isRecord = ex.type === "strength" && !editing && recordKind({ ...set, ...filled, weight: kg }, bestOf(history.get(normalizeExerciseName(ex.name))));
    if (isRecord) setRecord({ id: set.id, name: ex.name, text: formatSet({ ...filled, weight: kg }, "strength", unit) });
    buzz(isRecord ? "success" : "light");
    if (settings.autoRest && !editing && doneCount + 1 < allSets.length) startRest(settings.restSeconds);
  };

  const quit = async () => {
    const ok = await confirm({
      title: editing ? "Drop your changes?" : "Discard this workout?",
      body: editing ? "The saved workout stays as it was." : doneCount ? `The ${doneCount} ${doneCount === 1 ? "set" : "sets"} you ticked will be lost.` : "Nothing has been logged yet.",
      action: editing ? "Drop changes" : "Discard",
      cancel: "Keep going",
      danger: true,
    });
    if (!ok) return;
    discard();
    navigate(editing ? "/history" : "/", { replace: true });
  };

  const save = () => {
    const before = workouts.filter((w) => w.id !== draft.editing?.id);
    const saved = finish();
    if (!saved) return;
    setFinishing(false);
    if (editing) {
      toast("Changes saved.");
      navigate(`/history/${saved.id}`, { replace: true });
    } else {
      onFinished({ ...saved, records: findRecords(saved, before.filter((w) => w.date <= saved.date)) });
    }
  };

  const menuExercise = draft.exercises.find((e) => e.id === menu);
  return (
    <>
      <header className="sticky top-0 z-20 -mx-4 mb-5 bg-accent px-4 pb-3 text-onaccent sm:-mx-6 sm:px-6" style={{ paddingTop: "calc(var(--top) + 8px)", marginTop: "calc((var(--top) + 20px) * -1)" }}>
        <div className="flex items-center gap-3">
          <button className="icon-btn -ml-2 !text-onaccent hover:!bg-onaccent/10" aria-label="Minimise workout" onClick={() => navigate("/")}><ChevronDown size={26} /></button>
          <div className="min-w-0 flex-1 leading-none">
            {editing ? <span className="title text-lg">Editing workout</span> : <Elapsed since={draft.startedAt} />}
            <span className="ml-2.5 whitespace-nowrap text-sm font-bold">{doneCount}/{allSets.length} sets</span>
          </div>
          <button className="btn !min-h-[46px] bg-onaccent text-accent" onClick={() => setFinishing(true)}>{editing ? "Save" : "Finish"}</button>
        </div>
        {/* One notch per set, in workout order. */}
        <div className="mt-2 flex h-2 gap-[3px]" aria-hidden>
          {allSets.map((s) => <span key={s.id} className={`flex-1 rounded-[1.5px] transition-colors ${s.done ? "bg-onaccent" : "bg-onaccent/20"}`} />)}
        </div>
      </header>

      <h1 className="sr-only">{editing ? "Edit workout" : "Workout in progress"}</h1>
      <input aria-label="Workout name" className="title min-h-[44px] w-full bg-transparent text-[28px] placeholder:text-muted focus:outline-none" placeholder="Name this workout" maxLength={60} value={draft.name} onChange={(e) => patch({ name: e.target.value })} />

      <div className="mt-4 space-y-4">
        {draft.exercises.map((ex) => (
          <ExerciseCard key={ex.id} active={ex.id === current} ex={ex} entry={history.get(normalizeExerciseName(ex.name))} unit={unit} editing={editing}
            onTick={tick} onMenu={() => setMenu(ex.id)} patch={(fn) => patchExercise(ex.id, fn)} />
        ))}
      </div>
      <button className={`${draft.exercises.length ? "btn-soft" : "btn-primary"} mt-4 w-full`} onClick={() => setPicker("add")}><Plus size={20} aria-hidden /> Add exercise</button>
      <button className="mt-4 min-h-[48px] w-full font-semibold text-bad" onClick={quit}>{editing ? "Drop changes" : "Discard workout"}</button>

      {record && <RecordBurst key={record.id} name={record.name} text={record.text} />}
      {picker && <ExercisePicker title={picker === "add" ? "Add exercise" : "Swap for"} onPick={pick} onClose={() => setPicker(null)} />}
      {plates !== null && <Sheet title="Plate calculator" onClose={() => setPlates(null)}><PlateCalculator initial={plates} /></Sheet>}

      {menuExercise && (
        <Sheet title={menuExercise.name} onClose={() => setMenu(null)}>
          <div className="-mx-2">
            <button className="row" onClick={() => move(menu, -1)} disabled={draft.exercises[0].id === menu}><ArrowUp size={20} /> Move up</button>
            <button className="row" onClick={() => move(menu, 1)} disabled={draft.exercises.at(-1).id === menu}><ArrowDown size={20} /> Move down</button>
            <button className="row" onClick={() => { setPicker(menu); setMenu(null); }}><Repeat size={20} /> Swap exercise</button>
            {menuExercise.type === "strength" && (
              <button className="row" onClick={() => { setPlates(menuExercise.sets.find((s) => !s.done && s.weight)?.weight || [...menuExercise.sets].reverse().find((s) => s.weight)?.weight || ""); setMenu(null); }}><Calculator size={20} /> Plates for this weight</button>
            )}
            <Link className="row" to={`/exercises/${encodeURIComponent(normalizeExerciseName(menuExercise.name))}`}><LineChart size={20} /> Technique and history</Link>
            <button className="row text-bad" onClick={() => { setExercises(draft.exercises.filter((e) => e.id !== menu)); setMenu(null); }}><Trash2 size={20} /> Remove from workout</button>
          </div>
        </Sheet>
      )}

      {finishing && (
        <Sheet title={editing ? "Save changes" : "Finish workout"} onClose={() => setFinishing(false)}>
          {!result() ? (
            <>
              <p className="text-muted">{unticked ? "You've typed in some sets but not ticked any. Tick the ones you did so they're saved." : "Tick at least one set to save this workout."}</p>
              {unticked > 0 && <button className="btn-primary mt-5 w-full" onClick={() => tickAll(draft, setExercises)}>Tick all {unticked} filled sets</button>}
              <button className="btn-soft mt-3 w-full" onClick={() => setFinishing(false)}>Back to workout</button>
            </>
          ) : (
            <div className="space-y-4">
              {unticked > 0 && (
                <div className="rounded-2xl bg-raised p-4 text-sm">
                  <p>{unticked} filled-in {unticked === 1 ? "set isn't" : "sets aren't"} ticked and won't be saved.</p>
                  <button className="mt-1 min-h-[44px] font-bold text-accenttext" onClick={() => tickAll(draft, setExercises)}>Tick {unticked === 1 ? "it" : "them"}</button>
                </div>
              )}
              <Field label="Date"><input type="date" className="field" max={todayKey()} value={draft.date} onChange={(e) => e.target.value && patch({ date: e.target.value })} /></Field>
              <Field label="Notes"><textarea className="field py-3" rows={3} maxLength={1000} placeholder="How did it feel?" value={draft.notes} onChange={(e) => patch({ notes: e.target.value })} /></Field>
              <button className="btn-primary w-full" onClick={save}>{editing ? "Save changes" : `Save ${doneCount} ${doneCount === 1 ? "set" : "sets"}`}</button>
            </div>
          )}
        </Sheet>
      )}
    </>
  );
}

const tickAll = (draft, setExercises) =>
  setExercises(draft.exercises.map((ex) => ({ ...ex, sets: ex.sets.map((s) => ({ ...s, done: s.done || (hasValues(s, ex.type) && (ex.type !== "strength" || s.reps !== "")) })) })));

function ExerciseCard({ ex, entry, unit, editing, active, onTick, onMenu, patch }) {
  const last = entry?.sessions.at(-1);
  const best = useMemo(() => bestOf(entry), [entry]);
  const next = ex.type === "strength" && !editing ? suggestNext(last, ex.target, unit) : null;
  const fields = FIELDS[ex.type];
  const cols = { "--fields": fields.length };

  // Hints, best first: what you entered above, last time's matching set, the plan's target.
  const hintsFor = (index) =>
    Object.fromEntries(
      fields.map((f) => {
        const above = index > 0 && Boolean(ex.sets[index - 1].warmup) === Boolean(ex.sets[index].warmup) ? ex.sets[index - 1][f] : "";
        const prev = last?.sets[index] || last?.sets.at(-1);
        const before = f === "weight" ? toDisplay((!ex.sets[index].warmup && next) || prev?.[f], unit) : prev?.[f];
        const target = f === TARGET_FIELD[ex.type] ? parseInt(ex.target, 10) || "" : "";
        return [f, String((f === "weight" ? above || before : target || before || above) || "")];
      })
    );

  // What to put on the bar for the next set. Shown only for the exercise in progress, and only when plates add up exactly.
  const upNext = active && !editing && findExercise(ex.name)?.equipment === "Barbell" ? ex.sets.findIndex((s) => !s.done) : -1;
  const { bars, sizes } = PLATES[unit];
  const load = upNext >= 0 ? platesFor(ex.sets[upNext].weight || hintsFor(upNext).weight, bars[0], sizes) : null;

  return (
    <section className="card !px-3 sm:!px-5" aria-label={ex.name}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 pl-1">
          <h2 className="title text-xl">{ex.name}</h2>
          <p className="mt-0.5 text-sm text-muted">
            {next ? <>You hit every rep last time. Try <b className="text-accenttext">{toDisplay(next, unit)} {unit}</b>.</> : last ? `Last: ${relativeDay(last.date).toLowerCase()}` : ex.target ? `Target ${ex.target} ${{ strength: "reps", duration: "sec", cardio: "min", carry: "m" }[ex.type]}` : ex.muscleGroup}
          </p>
        </div>
        <button className="icon-btn -mr-1 -mt-1" onClick={onMenu} aria-label={`Options for ${ex.name}`}><MoreHorizontal size={22} /></button>
      </div>

      {load?.plates.length > 0 && !load.leftover && (
        <p className="mt-3 flex items-center gap-3 rounded-xl bg-raised pr-3 text-sm">
          <SideLoad plates={load.plates.slice(0, 9)} unit={unit} />
          <span className="min-w-0 py-1.5"><b>{load.plates.join(" + ")}</b> <span className="text-muted">each side of a {bars[0]} {unit} bar</span></span>
        </p>
      )}

      <div className="mt-3">
        <div className="set-grid pb-1 text-center text-xs font-semibold text-muted" style={cols} aria-hidden>
          <span>Set</span><span className="text-left">Last time</span>
          {fields.map((f) => <span key={f}>{labelOf(f, ex.type, unit)}</span>)}
          <span>Done</span>
        </div>
        {ex.sets.map((set, i) => {
          const hints = hintsFor(i);
          const record = set.done && ex.type === "strength" ? recordKind({ ...set, weight: toKg(set.weight, unit) }, best) : null;
          return (
            <div key={set.id} className={`set-grid -mx-1 rounded-xl mb-0.5 px-1 py-1 transition-colors duration-200 ${set.done ? "set-done bg-accent text-onaccent" : ""}`} style={cols}>
              <button className={`num h-12 rounded-xl text-center text-lg ${set.done ? "" : set.warmup ? "text-accenttext" : "text-muted"}`} aria-pressed={Boolean(set.warmup)} aria-label={`Warm-up, set ${i + 1}`}
                onClick={() => patch((x) => ({ sets: x.sets.map((s, j) => (j === i ? { ...s, warmup: !s.warmup } : s)) }))}>
                {record ? <Trophy size={18} className="mx-auto" role="img" aria-label={record === "weight" ? "Heaviest ever" : "Best estimated max"} /> : set.warmup ? "W" : i + 1}
              </button>
              <span className={`set-last truncate text-sm ${set.done ? "font-semibold" : "text-muted"}`}>{last?.sets[i] ? formatSet(last.sets[i], ex.type, unit).replace(` ${unit} `, " ") : "–"}</span>
              {fields.map((f) => (
                <input key={f} inputMode="decimal" autoComplete="off" aria-label={`Set ${i + 1} ${labelOf(f, ex.type, unit)}`} placeholder={hints[f]} value={set[f]} maxLength={12}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    const value = e.target.value.replace(",", ".").replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
                    patch((x) => ({ sets: x.sets.map((s, j) => (j === i ? { ...s, [f]: value } : s)) }));
                  }}
                  className={`num h-12 w-full min-w-0 rounded-xl text-center text-2xl focus:outline focus:outline-2 ${set.done ? "bg-transparent focus:outline-onaccent" : "bg-raised placeholder:text-muted/60 focus:outline-accenttext"}`} />
              ))}
              <button aria-pressed={set.done} aria-label={`Set ${i + 1} done`} onClick={() => onTick(ex, i, hints)}
                className={`flex h-12 w-12 items-center justify-center rounded-xl transition active:scale-90 ${set.done ? "bg-onaccent text-accent" : "bg-raised text-muted"}`}>
                <Check size={22} strokeWidth={3} aria-hidden />
              </button>
            </div>
          );
        })}
      </div>

      {ex.sets.length > 0 && !entry && !editing && <p className="mt-1 pl-1 text-xs text-muted">Tap a set number to mark it as a warm-up.</p>}
      <div className="mt-2 flex gap-2">
        <button className="btn-soft !min-h-[44px] flex-1 text-sm" onClick={() => patch((x) => ({ sets: [...x.sets, { ...Object.fromEntries(fields.map((f) => [f, ""])), id: newId(), done: false }] }))}><Plus size={18} aria-hidden /> Add set</button>
        {ex.sets.length > 1 && (
          <button className="btn-soft !min-h-[44px] !px-4 text-sm" aria-label="Remove last set" onClick={() => patch((x) => ({ sets: x.sets.slice(0, -1) }))}><Minus size={18} /></button>
        )}
      </div>
      <input aria-label={`Notes for ${ex.name}`} className="mt-2 min-h-[44px] w-full rounded-xl bg-transparent px-1 text-base placeholder:text-muted focus:outline-none" placeholder={last?.notes ? `Last note: ${last.notes}` : "Add a note"} maxLength={300} value={ex.notes} onChange={(e) => patch(() => ({ notes: e.target.value }))} />
    </section>
  );
}

/* ---------- After ---------- */
function Finished({ workout }) {
  useLayoutEffect(() => setSection("finished"), []);
  const { unit, workouts } = useStore();
  const toast = useToast();
  const s = summarize(workout);
  const minutes = Math.round(workout.durationSec / 60);
  const share = async () => {
    const lines = [
      workout.name || "Workout done",
      [minutes && `${minutes} min`, `${s.sets} sets`, s.volume && `${compact(volumeIn(s.volume, unit))} ${unit} lifted`].filter(Boolean).join(", "),
      ...workout.records.map((r) => `New best: ${r.name} ${formatSet(r.set, "strength", unit)}`),
    ];
    const how = await shareText(lines.join("\n"));
    if (how === "copied") toast("Copied. Paste it anywhere.");
    if (how === "failed") toast("Sharing isn't available in this browser.", "bad");
  };
  return (
    <div className="mx-auto max-w-lg">
      <header className="flood flood-top pb-8">
        <FloodBackground />
        {/* A good lift gets three white lights from the judges. */}
        <div className="-mx-4 mb-7 flex justify-center gap-5 bg-[#0e1116] px-4 pb-8 pt-9" style={{ marginTop: "calc((var(--top) + 24px) * -1)", paddingTop: "calc(var(--top) + 36px)" }} role="img" aria-label="Three white lights: good lift">
          {[0, 1, 2].map((i) => <span key={i} className="light-on h-[76px] w-[76px] rounded-full bg-white" style={{ boxShadow: "0 0 34px rgb(255 255 255 / 0.55)", animationDelay: `${350 + i * 320}ms` }} />)}
        </div>
        <h1 className="display">Workout saved</h1>
        <p className="mt-3 text-lg font-semibold">{workout.name ? `${workout.name}. ` : ""}That's number {workouts.length}.</p>
        <dl className="mt-7 grid grid-cols-3 gap-4">
          {[["Minutes", minutes || "–"], ["Sets", <Count key="s" value={s.sets} />], [`Lifted, ${unit}`, s.volume ? <Count key="v" value={volumeIn(s.volume, unit)} format={compact} /> : "–"]].map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse justify-end border-t-[3px] border-onaccent pt-2"><dt className="mt-1 text-sm font-bold">{k}</dt><dd className="num text-5xl leading-none">{v}</dd></div>
          ))}
        </dl>
      </header>
      {workout.records.length > 0 && (
        <Section title={workout.records.length === 1 ? "New personal best" : `${workout.records.length} new personal bests`}>
          <ul className="list">
            {workout.records.map((r) => (
              <li key={r.name} className="flex items-center gap-3 py-3.5">
                <Trophy size={20} className="shrink-0 text-accenttext" aria-hidden />
                <span className="min-w-0 flex-1"><b className="block">{r.name}</b><span className="text-sm text-muted">{r.kind === "weight" ? "Heaviest ever" : "Best estimated one-rep max"}</span></span>
                <span className="num text-3xl">{formatSet(r.set, "strength", unit)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button className="btn-soft" onClick={share}>Share</button>
        <Link className="btn-primary" to="/">Done</Link>
      </div>
    </div>
  );
}
