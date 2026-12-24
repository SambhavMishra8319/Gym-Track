import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Droplets, Minus, Plus, Trash2 } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { Meter, PageHeader, Section, useConfirm, useToast } from "../components/ui";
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
      <PageHeader title="Food">
        <div className="flex items-center rounded-2xl bg-surface">
          <button className="icon-btn" aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}><ChevronLeft size={20} /></button>
          <span className="min-w-[84px] text-center text-sm font-bold" aria-live="polite">{relativeDay(date)}</span>
          <button className="icon-btn" aria-label="Next day" disabled={date >= today} onClick={() => setDate(addDays(date, 1))}><ChevronRight size={20} /></button>
        </div>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className="card" aria-label="Calories and macros">
          <div className="flex items-end justify-between gap-3">
            <p className="num text-5xl leading-none">{Math.abs(left).toLocaleString()}<span className="ml-2 text-lg text-muted">kcal {left >= 0 ? "left" : "over"}</span></p>
            <Link to="/settings#targets" className="flex min-h-[44px] items-end text-sm font-bold text-accenttext">Edit targets</Link>
          </div>
          <p className="mt-2 text-sm text-muted">{totals.calories.toLocaleString()} eaten of {targets.calories.toLocaleString()}</p>
          <div className="mt-3"><Meter label="Calories" value={totals.calories} max={targets.calories} color="rgb(var(--ink))" /></div>
          <div className="mt-5 grid grid-cols-3 gap-4">
            {MACROS.map(([k, label, color]) => (
              <div key={k}>
                <p className="text-sm text-muted">{label}</p>
                <p className="num mb-2 text-xl">{Math.round(totals[k])}<span className="text-sm text-muted"> / {targets[k]} g</span></p>
                <Meter label={label} value={totals[k]} max={targets[k]} color={color} />
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">Fibre {Math.round(totals.fiber)} g</p>
        </section>
        <section className="card" aria-label="Water">
          <div className="flex items-baseline justify-between"><h2 className="font-bold">Water</h2><span className="text-sm text-muted">Goal {targets.water} L</span></div>
          <p className="num mt-2 text-4xl">{water.toFixed(2).replace(/0$/, "")}<span className="text-lg text-muted"> L</span></p>
          <div className="mt-3"><Meter label="Water" value={water} max={targets.water} color="var(--c2)" /></div>
          <div className="mt-4 grid grid-cols-[auto_1fr_1fr] gap-2">
            <button className="btn-soft !min-h-[44px] !px-3.5" aria-label="Remove 250 ml" disabled={!water} onClick={() => update({ water: Math.max(0, Math.round((water - 0.25) * 100) / 100) })}><Minus size={18} /></button>
            {[0.25, 0.5].map((l) => <button key={l} className="btn-soft !min-h-[44px] !px-2 text-sm" onClick={() => update({ water: Math.round((water + l) * 100) / 100 })}><Droplets size={16} aria-hidden /> {l * 1000} ml</button>)}
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {MEALS.map(([id, label]) => {
          const foods = meals[id] || [];
          const t = getTotals(foods);
          return (
            <section key={id} className="card" aria-label={label}>
              <div className="flex items-center justify-between gap-3">
                <div><h2 className="font-bold">{label}</h2>{foods.length > 0 && <p className="text-sm text-muted">{t.calories} kcal · {Math.round(t.protein)} g protein</p>}</div>
                <button className="btn-soft !min-h-[44px] !px-4 text-sm" onClick={() => setAdding(id)} aria-label={`Add food to ${label.toLowerCase()}`}><Plus size={18} aria-hidden /> Add</button>
              </div>
              {foods.length > 0 ? (
                <ul className="mt-2 divide-y divide-line">
                  {foods.map((f) => (
                    <li key={f.id} className="flex items-center gap-2 py-2">
                      <button className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 text-left disabled:cursor-default disabled:opacity-100" disabled={!(f.grams > 0)} aria-label={`${f.name}, ${f.calories} kcal${f.grams > 0 ? ". Change amount" : ""}`} onClick={() => setEditing({ meal: id, entry: f })}>
                        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{f.name}</span><span className="block truncate text-sm text-muted">{f.servingName ? `${f.quantity} × ${f.servingName}` : "Quick add"}{f.grams ? `, ${Math.round(f.grams)} g` : ""}</span></span>
                        <span className="num text-lg">{f.calories}</span>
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
