import { Choice, Field } from "./ui";
import { ACTIVITY } from "../utils/nutrition";

export const GOALS = [["build muscle", "Build muscle"], ["lose fat", "Lose fat"], ["strength", "Get stronger"], ["endurance", "Stay fit"]];
const digits = (v) => v.replace(",", ".").replace(/[^0-9.]/g, "").slice(0, 5);

/** Body details used only to estimate calorie targets. value.weight is in the display unit. */
export function BodyDetails({ value, onChange, unit }) {
  const set = (k) => (v) => onChange({ ...value, [k]: v });
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Field label="Age"><input inputMode="numeric" className="field num text-lg" value={value.age} onChange={(e) => set("age")(digits(e.target.value))} /></Field>
        <Field label="Height, cm"><input inputMode="decimal" className="field num text-lg" value={value.height} onChange={(e) => set("height")(digits(e.target.value))} /></Field>
        <Field label={`Weight, ${unit}`}><input inputMode="decimal" className="field num text-lg" value={value.weight} onChange={(e) => set("weight")(digits(e.target.value))} /></Field>
      </div>
      <div><p className="mb-1.5 text-sm font-semibold">Sex, for the calorie formula</p><Choice label="Sex" className="grid grid-cols-3 gap-2" value={value.sex} onChange={set("sex")} options={[["female", "Female"], ["male", "Male"], ["none", "Rather not say"]]} /></div>
      <Field label="Outside the gym you are"><select className="field" value={value.activity} onChange={(e) => set("activity")(e.target.value)}>{ACTIVITY.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></Field>
    </div>
  );
}
