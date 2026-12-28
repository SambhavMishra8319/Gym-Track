import { useState } from "react";
import { useStore } from "../store/StoreProvider";
import { useSession } from "../store/SessionProvider";
import { Field, PageHeader, Section } from "../components/ui";
import { PlateCalculator } from "../components/PlateCalculator";
import { estimate1RM } from "../lib/training";
import { primeSound } from "../native";

export default function Tools() {
  const { unit } = useStore();
  const { startRest } = useSession();
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const max = estimate1RM(weight, reps);
  const step = unit === "lbs" ? 5 : 2.5;
  return (
    <>
      <PageHeader title="Tools" back="/" />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card"><h2 className="mb-4 text-lg font-bold">Plate calculator</h2><PlateCalculator /></section>
        <section className="card">
          <h2 className="text-lg font-bold">One-rep max</h2>
          <p className="mb-4 text-sm text-muted">Estimated from a hard set, so you don't have to test it.</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Weight, ${unit}`}><input inputMode="decimal" className="field num text-xl" maxLength={6} value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^0-9.]/g, ""))} /></Field>
            <Field label="Reps"><input inputMode="numeric" className="field num text-xl" maxLength={2} value={reps} onChange={(e) => setReps(e.target.value.replace(/\D/g, ""))} /></Field>
          </div>
          <div className="mt-5" aria-live="polite">
            {max > 0 ? (
              <>
                <p className="num text-5xl">{Math.round(max)}<span className="text-2xl text-muted"> {unit}</span></p>
                <table className="mt-4 w-full text-left">
                  <thead className="text-sm text-muted"><tr><th className="py-1 font-semibold">Goal</th><th className="font-semibold">Reps</th><th className="text-right font-semibold">Weight</th></tr></thead>
                  <tbody>{[["Strength", "3–5", 0.87], ["Muscle", "8–10", 0.75], ["Endurance", "12–15", 0.65]].map(([g, r, k]) => <tr key={g} className="border-t border-line"><td className="py-2.5">{g}</td><td>{r}</td><td className="num text-right text-lg">{Math.round((max * k) / step) * step} {unit}</td></tr>)}</tbody>
                </table>
              </>
            ) : <p className="text-muted">{Number(reps) > 15 ? "Use a set of 15 reps or fewer. Beyond that the estimate isn't reliable." : "Enter a weight and the reps you managed."}</p>}
          </div>
        </section>
      </div>
      <Section title="Rest timer">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{[30, 60, 90, 120, 180, 300].map((s) => <button key={s} className="btn-soft num text-lg" onClick={() => { primeSound(); startRest(s); }}>{s < 60 ? `${s} sec` : `${s / 60} min`}</button>)}</div>
      </Section>
    </>
  );
}
