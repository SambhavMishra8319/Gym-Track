import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Minus, Plus, Trash2 } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { Count, Meter, PageHeader, Section, Tank, useConfirm, useToast } from "../components/ui";
import { ChartCard, Plot } from "../components/Charts";
import { AddFood, EditFood } from "../components/diet/AddFood";
import { addDays, formatDate, relativeDay, todayKey } from "../lib/dates";
import { getDailyTotals, getTotals, newId } from "../utils/nutrition";

const MEALS = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["snacks", "Snacks"], ["dinner", "Dinner"]];
const MACROS = [["protein", "Protein", "var(--c1)"], ["carbs", "Carbs", "var(--c2)"], ["fat", "Fat", "var(--c3)"]];

export default function DietTracker() {
  const { diet, settings, save } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const today = todayKey();
  const [date, setDate] = useState(today);
  const [adding, setAdding] = useState(null);
  const [editing, setEditing] = useState(null); // { meal, entry }
  const day = diet[date] || {};
  const meals = day.meals || {};
  const water = day.water || 0;
  const totals = getDailyTotals(meals);
  const { targets } = settings;
  const left = targets.calories - totals.calories;

  const update = (patch) => {
    const next = { meals, water, ...patch };
    save("diet", { ...next, date, totals: getDailyTotals(next.meals) }, date);
  };
  const setMeal = (id, foods) => update({ meals: { ...meals, [id]: foods } });
  const yesterday = diet[addDays(date, -1)]?.meals || {};
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({ date: d, value: getDailyTotals(diet[d]?.meals).calories })), [diet, today]);
  const logged = week.filter((d) => d.value > 0);

  return (
    <>
      <PageHeader title="Food" plate={10} action={
        <div className="flex items-center rounded-xl bg-bg text-ink">
          <button className="icon-btn !text-ink" aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}><ChevronLeft size={20} /></button>
          <span className="min-w-[76px] text-center text-sm font-bold" aria-live="polite">{relativeDay(date)}</span>
          <button className="icon-btn !text-ink" aria-label="Next day" disabled={date >= today} onClick={() => setDate(addDays(date, 1))}><ChevronRight size={20} /></button>
        </div>
      }>
        <p className="num mt-8 text-[clamp(88px,29vw,160px)] leading-[0.78]"><Count value={Math.abs(left)} /></p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4">
          <p className="font-semibold">kcal {left >= 0 ? "left" : "over"}, {totals.calories.toLocaleString()} eaten of {targets.calories.toLocaleString()}</p>
          <Link to="/settings#targets" className="flex min-h-[44px] items-center text-sm font-bold underline underline-offset-4">Edit targets</Link>
        </div>
      </PageHeader>

      <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[1.5fr_1fr]">
        <section aria-label="Macros">
          <div className="grid grid-cols-3 gap-4">
            {MACROS.map(([k, label, color]) => (
              <div key={k}>
                <p className="num text-[40px] leading-none"><Count value={totals[k]} /><span className="text-lg text-muted"> g</span></p>
                <p className="mb-2.5 mt-1 text-sm"><b className="block">{label}</b> <span className="text-muted">of {targets[k]}</span></p>
                <Meter label={label} value={totals[k]} max={targets[k]} color={color} />
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">Fibre {Math.round(totals.fiber)} g</p>
        </section>
        <Tank label="Water" fill="water" className="!min-h-[190px]" value={<Count value={water} format={(v) => v.toFixed(2).replace(/0$/, "")} />} unit="L" now={water} max={targets.water} note={`of ${targets.water} L`}>
          <div className="grid grid-cols-[auto_1fr_1fr] gap-2">
            <button className="btn !min-h-[44px] bg-ink !px-3.5 text-bg" aria-label="Remove 250 ml" disabled={!water} onClick={() => update({ water: Math.max(0, Math.round((water - 0.25) * 100) / 100) })}><Minus size={18} /></button>
            {[0.25, 0.5].map((l) => <button key={l} className="btn !min-h-[44px] bg-ink !px-2 text-sm text-bg" onClick={() => update({ water: Math.round((water + l) * 100) / 100 })}><Plus size={16} aria-hidden /> {l * 1000} ml</button>)}
          </div>
        </Tank>
      </div>

      <div className="mt-9 grid gap-x-10 lg:grid-cols-2">
        {MEALS.map(([id, label]) => {
          const foods = meals[id] || [];
          const t = getTotals(foods);
          return (
            <section key={id} className="border-t border-line py-4" aria-label={label}>
              <div className="flex items-center justify-between gap-3">
                <div><h2 className="title text-xl">{label}</h2>{foods.length > 0 && <p className="text-sm text-muted">{t.calories} kcal · {Math.round(t.protein)} g protein</p>}</div>
                <button className="btn-soft !min-h-[44px] !px-4 text-sm" onClick={() => setAdding(id)} aria-label={`Add food to ${label.toLowerCase()}`}><Plus size={18} aria-hidden /> Add</button>
              </div>
              {foods.length > 0 ? (
                <ul className="mt-2 divide-y divide-line">
                  {foods.map((f) => (
                    <li key={f.id} className="flex items-center gap-2 py-2">
                      <button className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 text-left disabled:cursor-default disabled:opacity-100" disabled={!(f.grams > 0)} aria-label={`${f.name}, ${f.calories} kcal${f.grams > 0 ? ". Change amount" : ""}`} onClick={() => setEditing({ meal: id, entry: f })}>
                        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{f.name}</span><span className="block truncate text-sm text-muted">{f.servingName ? `${f.quantity} × ${f.servingName}` : "Quick add"}{f.grams ? `, ${Math.round(f.grams)} g` : ""}</span></span>
                        <span className="num text-2xl">{f.calories}</span>
                      </button>
                      <button className="icon-btn" aria-label={`Remove ${f.name}`} onClick={() => setMeal(id, foods.filter((x) => x.id !== f.id))}><Trash2 size={18} /></button>
                    </li>
                  ))}
                </ul>
              ) : yesterday[id]?.length > 0 && (
                <button className="mt-2 min-h-[44px] text-sm font-semibold text-muted hover:text-ink" onClick={() => { setMeal(id, yesterday[id].map((f) => ({ ...f, id: newId() }))); toast(`Copied ${yesterday[id].length} ${yesterday[id].length === 1 ? "item" : "items"}.`); }}>Copy from the day before: {yesterday[id].map((f) => f.name).join(", ").slice(0, 60)}</button>
              )}
            </section>
          );
        })}
      </div>

      {logged.length > 1 && (
        <Section title="Last 7 days">
          <ChartCard title="Calories per day" note={`Average ${Math.round(logged.reduce((s, d) => s + d.value, 0) / logged.length).toLocaleString()} on days you logged. Dashed line: your target.`} columns={["Day", "kcal"]} rows={week.map((d) => [formatDate(d.date), d.value || "Not logged"]).reverse()}>
            <Plot kind="bar" points={week} target={targets.calories} format={(v) => v.toLocaleString()} label="Calories per day" xLabel={(d) => formatDate(d, { weekday: "short" })} />
          </ChartCard>
        </Section>
      )}

      {(totals.calories > 0 || water > 0) && (
        <button className="mt-4 min-h-[48px] w-full text-sm font-semibold text-bad" onClick={async () => (await confirm({ title: "Clear this day?", body: `Removes all food and water for ${relativeDay(date).toLowerCase()}.`, action: "Clear", danger: true })) && update({ meals: Object.fromEntries(MEALS.map(([m]) => [m, []])), water: 0 })}>Clear this day</button>
      )}
      <p className="mt-4 text-sm text-muted">Values for generic foods are typical estimates, and recipes vary. Don't rely on them for medical diets.</p>

      {editing && <EditFood entry={editing.entry} onClose={() => setEditing(null)} onSave={(next) => { setMeal(editing.meal, meals[editing.meal].map((f) => (f.id === next.id ? next : f))); setEditing(null); }} />}
      {adding && <AddFood meal={MEALS.find(([m]) => m === adding)[1]} onClose={() => setAdding(null)} onAdd={(food) => { setMeal(adding, [...(meals[adding] || []), food]); setAdding(null); toast(`${food.name} added.`); }} />}
    </>
  );
}
