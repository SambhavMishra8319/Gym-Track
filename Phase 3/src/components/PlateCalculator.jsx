import { useState } from "react";
import { useStore } from "../store/StoreProvider";
import { Field } from "./ui";
import { LoadedBarbell, plateColor } from "./Barbell";
import { PLATES, platesFor } from "../lib/units";

export function PlateCalculator({ initial = "" }) {
  const { unit } = useStore();
  const { bars, sizes } = PLATES[unit];
  const [weight, setWeight] = useState(initial || (unit === "lbs" ? "135" : "60"));
  const [bar, setBar] = useState(bars[0]);
  const { plates, leftover } = platesFor(weight, bar, sizes);
  const counts = [...new Set(plates)].map((p) => [p, plates.filter((x) => x === p).length]);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label={`Total weight, ${unit}`}><input inputMode="decimal" maxLength={6} className="field num text-xl" value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^0-9.]/g, ""))} /></Field>
        <Field label="Bar"><select className="field" value={bar} onChange={(e) => setBar(Number(e.target.value))}>{bars.map((b) => <option key={b} value={b}>{b} {unit}</option>)}</select></Field>
      </div>
      <LoadedBarbell plates={plates.slice(0, 12)} unit={unit} />
      <div aria-live="polite">
        {counts.length ? (
          <>
            <p className="text-sm text-muted">Each side</p>
            <ul className="mt-1.5 flex flex-wrap gap-2">
              {counts.map(([p, n]) => (
                <li key={p} className="flex items-center gap-2 rounded-xl bg-raised px-3 py-2">
                  <span className="h-3.5 w-3.5 rounded-full" style={{ background: plateColor(p, unit) }} aria-hidden />
                  <span className="num text-lg">{n} × {p}</span>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="text-muted">{Number(weight) < bar ? "That's lighter than the bar." : "Just the bar."}</p>}
        {leftover > 0 && <p className="mt-3 text-sm text-muted">{leftover} {unit} can't be made with standard plates.</p>}
      </div>
    </div>
  );
}
