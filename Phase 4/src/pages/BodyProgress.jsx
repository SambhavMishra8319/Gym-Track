import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { Choice, Field, Section, Sheet, Stat, useConfirm, useToast } from "../components/ui";
import { ChartCard, Plot } from "../components/Charts";
import { addDays, formatDate, relativeDay, todayKey } from "../lib/dates";
import { toDisplay, toKg } from "../lib/units";

const MEASURES = [["chest", "Chest", "cm"], ["waist", "Waist", "cm"], ["arms", "Arms", "cm"], ["hips", "Hips", "cm"], ["thighs", "Thighs", "cm"], ["bodyFat", "Body fat", "%"]];
const num = (v) => v.replace(",", ".").replace(/[^0-9.]/g, "");

export default function Body() {
  const { weights, bodyMetrics, unit, save, remove } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const [form, setForm] = useState(null); // { kind: "weight" | "body", ... }
  const [metric, setMetric] = useState("waist");
  const latest = weights[0];
  // Oldest entry inside the last 30 days, for a like-for-like change.
  const month = weights.filter((w) => w.date >= addDays(todayKey(), -30)).at(-1);
  const change = latest && month && month.id !== latest.id ? Number(toDisplay(latest.weight, unit)) - Number(toDisplay(month.weight, unit)) : null;
  const week = weights.filter((w) => w.date > addDays(todayKey(), -7));
  const average = week.length ? week.reduce((s, w) => s + Number(w.weight), 0) / week.length : null;
  const points = useMemo(() => weights.slice(0, 90).map((w) => ({ date: w.date, value: Number(toDisplay(w.weight, unit)) })).reverse(), [weights, unit]);
  const latestOf = (k) => bodyMetrics.find((m) => m[k]);
  const metricPoints = bodyMetrics.filter((m) => Number(m[metric]) > 0).slice(0, 60).map((m) => ({ date: m.date, value: Number(m[metric]) })).reverse();
  const [, metricName, metricUnit] = MEASURES.find(([k]) => k === metric);

  const submit = (e) => {
    e.preventDefault();
    if (form.kind === "weight") {
      const kg = toKg(form.weight, unit);
      if (!(kg >= 20 && kg <= 400)) return setForm({ ...form, error: `Check that weight. It should be in ${unit}.` });
      save("weights", { date: form.date, weight: kg, ...(form.id ? { updatedAt: new Date().toISOString() } : { createdAt: new Date().toISOString() }) }, form.id);
    } else {
      const { kind, error, ...data } = form;
      if (!MEASURES.some(([k]) => data[k])) return setForm({ ...form, error: "Fill in at least one measurement." });
      save("bodyMetrics", { ...data, createdAt: new Date().toISOString() });
    }
    setForm(null);
    toast("Saved.");
  };
  const del = async (col, id) => (await confirm({ title: "Delete this entry?", action: "Delete", danger: true })) && remove(col, id);
  const addButton = (text, onClick) => <button className="flex min-h-[44px] items-center gap-1 text-sm font-bold text-accenttext" onClick={onClick}><Plus size={18} aria-hidden /> {text}</button>;

  return (
    <>
      <Section title="Body weight" className="!mt-0" action={addButton("Log weight", () => setForm({ kind: "weight", date: todayKey(), weight: "" }))}>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Now" value={latest ? toDisplay(latest.weight, unit) : "–"} unit={latest ? unit : ""} />
          <Stat label="7-day average" value={average ? (Math.round(Number(toDisplay(average, unit)) * 10) / 10).toFixed(1) : "–"} />
          <Stat label="Past 30 days" value={change === null ? "–" : `${change > 0 ? "+" : change < 0 ? "−" : ""}${Math.abs(change).toFixed(1)}`} />
        </div>
        {points.length > 1 && <div className="mt-3"><ChartCard title={`Body weight, ${unit}`} columns={["Date", unit]} rows={points.map((p) => [formatDate(p.date), p.value]).reverse()}><Plot points={points} label="Body weight" /></ChartCard></div>}
        {weights.length > 0 && (
          <ul className="card mt-3 !p-2">
            {weights.slice(0, 5).map((w) => (
              <li key={w.id} className="flex items-center">
                <button className="row flex-1" onClick={() => setForm({ kind: "weight", id: w.id, date: w.date, weight: toDisplay(w.weight, unit) })}><span className="sr-only">Edit</span><span className="flex-1 text-muted">{relativeDay(w.date)}</span><span className="num text-lg">{toDisplay(w.weight, unit)} {unit}</span></button>
                <button className="icon-btn" aria-label={`Delete entry from ${formatDate(w.date)}`} onClick={() => del("weights", w.id)}><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Measurements" action={addButton("Measure", () => setForm({ kind: "body", date: todayKey(), note: "" }))}>
        <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
          {MEASURES.map(([k, label, u]) => { const m = latestOf(k); return <Stat key={k} label={label} value={m ? m[k] : "–"} unit={m ? u : ""} />; })}
        </div>
        {bodyMetrics.length > 1 && (
          <div className="mt-4">
            <Choice label="Measurement" className="scroller" value={metric} onChange={setMetric} options={MEASURES.map(([k, l]) => [k, l])} />
            <div className="mt-3">
              {metricPoints.length > 1 ? <ChartCard title={`${metricName}, ${metricUnit}`} columns={["Date", metricUnit]} rows={metricPoints.map((p) => [formatDate(p.date), p.value]).reverse()}><Plot points={metricPoints} label={metricName} /></ChartCard> : <p className="card text-muted">Two {metricName.toLowerCase()} entries make a trend.</p>}
            </div>
          </div>
        )}
        {bodyMetrics.length > 0 && (
          <ul className="card mt-3 divide-y divide-line !py-1">
            {bodyMetrics.slice(0, 10).map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1"><b className="block">{formatDate(m.date)}</b><span className="block text-sm text-muted">{MEASURES.filter(([k]) => m[k]).map(([k, l, u]) => `${l} ${m[k]} ${u}`).join(" · ")}</span>{m.note && <span className="block text-sm">{m.note}</span>}</span>
                <button className="icon-btn" aria-label={`Delete measurements from ${formatDate(m.date)}`} onClick={() => del("bodyMetrics", m.id)}><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {form && (
        <Sheet title={form.kind === "weight" ? (form.id ? "Edit weight" : "Log weight") : "New measurements"} onClose={() => setForm(null)}>
          <form className="space-y-4" onSubmit={submit}>
            <Field label="Date"><input type="date" className="field" required max={todayKey()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            {form.kind === "weight" ? (
              <Field label={`Weight, ${unit}`} error={form.error}><input autoFocus inputMode="decimal" className="field num text-2xl" maxLength={6} value={form.weight} onChange={(e) => setForm({ ...form, weight: num(e.target.value), error: "" })} /></Field>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">{MEASURES.map(([k, l, u]) => <Field key={k} label={`${l}, ${u}`}><input inputMode="decimal" className="field num text-lg" maxLength={5} value={form[k] || ""} onChange={(e) => setForm({ ...form, [k]: num(e.target.value), error: "" })} /></Field>)}</div>
                <Field label="Note" error={form.error}><input className="field" maxLength={200} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
              </>
            )}
            <button className="btn-primary w-full">Save</button>
          </form>
        </Sheet>
      )}
    </>
  );
}
