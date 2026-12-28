import { useState } from "react";
import { useStore } from "../store/StoreProvider";
import { Choice, Field } from "../components/ui";
import { WeekBarbell } from "../components/Barbell";
import { BodyDetails, GOALS } from "../components/TargetsForm";
import { calculateTargets } from "../utils/nutrition";
import { PROGRAMS } from "../data/workoutPlans";
import { toKg } from "../lib/units";
import { todayKey } from "../lib/dates";
import { APP } from "../config/app";

export default function Onboarding() {
  const { saveSettings, saveProfile, save, user, profile, weights } = useStore();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: profile.displayName || user.displayName || "", weightUnit: "kg", goal: "build muscle", program: "fullbody", weeklyGoal: 3, age: "", height: "", weight: "", sex: "none", activity: "light" });
  const [error, setError] = useState("");
  const set = (patch) => setF({ ...f, ...patch });

  const finish = (withBody) => {
    const kg = toKg(f.weight, f.weightUnit);
    const targets = withBody ? calculateTargets({ ...f, weight: kg }) : null;
    if (withBody && !targets) return setError("Check those numbers. Targets work for ages 18 to 100, with height in cm.");
    if (f.name.trim()) saveProfile({ displayName: f.name.trim(), ...(user.email ? { email: user.email } : {}) });
    if (targets && !weights.length) save("weights", { date: todayKey(), weight: kg, createdAt: new Date().toISOString() });
    saveSettings({
      onboarded: true, weightUnit: f.weightUnit, goal: f.goal, program: f.program, weeklyGoal: f.weeklyGoal,
      ...(targets ? { targets, age: f.age, height: f.height, sex: f.sex, activity: f.activity } : {}),
    });
  };

  const steps = [
    {
      title: `Welcome to ${APP.name}`, sub: "Three quick questions, then you can train.",
      body: (
        <>
          <Field label="What should we call you? (optional)"><input className="field" autoComplete="given-name" maxLength={40} value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <div><p className="mb-1.5 text-sm font-semibold">Weights in</p><Choice label="Weight unit" value={f.weightUnit} onChange={(weightUnit) => set({ weightUnit })} options={[["kg", "Kilograms"], ["lbs", "Pounds"]]} /></div>
          <div><p className="mb-1.5 text-sm font-semibold">Main goal</p><Choice label="Main goal" value={f.goal} onChange={(goal) => set({ goal })} options={GOALS} /></div>
        </>
      ),
    },
    {
      title: "Pick a program", sub: "It suggests a workout each day. Change it whenever you like.",
      body: (
        <>
          <div className="space-y-2" role="group" aria-label="Program">
            {[...PROGRAMS].sort((a, b) => a.days - b.days).map((p) => (
              <button key={p.id} type="button" aria-pressed={f.program === p.id} onClick={() => set({ program: p.id, weeklyGoal: p.days })} className={`w-full rounded-2xl border p-4 text-left transition ${f.program === p.id ? "border-accent bg-accent text-onaccent" : "border-line"}`}>
                <span className="flex justify-between gap-3 font-bold">{p.name}<span className="shrink-0 text-sm font-semibold">{p.days} days a week</span></span>
                <span className="mt-1 block text-sm">{p.level}. {p.about}</span>
              </button>
            ))}
          </div>
          <div className="card !bg-raised"><WeekBarbell done={0} goal={f.weeklyGoal} /><p className="mt-2 text-center text-sm text-muted">Every day you train loads a plate. Your week: {f.weeklyGoal}.</p></div>
        </>
      ),
    },
    {
      title: "Set your food targets", sub: "Used to estimate daily calories and protein. You can skip this.",
      body: <><BodyDetails value={f} unit={f.weightUnit} onChange={(v) => { setF(v); setError(""); }} />{error && <p role="alert" className="text-sm text-bad">{error}</p>}<p className="text-sm text-muted">This is an estimate, not medical advice. Talk to a doctor first if you are pregnant, or have a health condition or an eating disorder.</p></>,
    },
  ];
  const s = steps[step];
  const last = step === steps.length - 1;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5" style={{ paddingTop: "calc(var(--top) + 28px)", paddingBottom: "calc(var(--bottom) + 20px)" }}>
      <p className="text-sm font-semibold text-muted">Step {step + 1} of {steps.length}</p>
      <h1 className="display mt-2 !text-[clamp(36px,11vw,56px)]">{s.title}</h1>
      <p className="mt-2 text-muted">{s.sub}</p>
      <div className="mt-6 flex-1 space-y-5">{s.body}</div>
      <div className="mt-8 grid gap-2">
        <button className="btn-primary" onClick={() => (last ? finish(true) : setStep(step + 1))}>{last ? "Set targets and start" : "Continue"}</button>
        {last && <button className="btn-soft" onClick={() => finish(false)}>Skip for now</button>}
        {step > 0 && <button className="min-h-[44px] font-semibold text-muted" onClick={() => setStep(step - 1)}>Back</button>}
      </div>
    </main>
  );
}
