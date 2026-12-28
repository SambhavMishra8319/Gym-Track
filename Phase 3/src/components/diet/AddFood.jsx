import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { Barcode, ChevronLeft, PencilLine, Zap } from "lucide-react";
import { Field, Sheet, Spinner } from "../ui";
import { SearchBox } from "../ExercisePicker";
import { useStore } from "../../store/StoreProvider";
import { FOODS } from "../../data/foodLibrary";
import { lookupBarcode, searchFoods } from "../../utils/foodSearch";
import { calculateNutrition, newId } from "../../utils/nutrition";

const N = [["calories", "Calories, kcal"], ["protein", "Protein, g"], ["carbs", "Carbs, g"], ["fat", "Fat, g"], ["fiber", "Fibre, g"]];
const dec = (v) => v.replace(",", ".").replace(/[^0-9.]/g, "").slice(0, 6);

const Scanner = lazy(() => import("./Scanner"));

/** Change how much of a logged food you ate. Its values are kept, scaled to the new amount. */
export function EditFood({ entry, onSave, onClose }) {
  const { customFoods } = useStore();
  const k = 100 / entry.grams;
  const food = [...customFoods, ...FOODS].find((f) => f.id === entry.foodId) || {
    id: entry.foodId, name: entry.name, category: entry.category, servings: [["100 g", 100]],
    n: ["calories", "protein", "carbs", "fat", "fiber"].map((key) => (entry[key] || 0) * k),
  };
  const serving = food.servings.findIndex(([name]) => name === entry.servingName);
  return (
    <Sheet title={entry.name} onClose={onClose}>
      <Amount food={food} start={{ serving, quantity: String(serving === -1 ? entry.grams : entry.quantity) }} action="Save amount" onAdd={(next) => onSave({ ...next, id: entry.id })} />
    </Sheet>
  );
}

export function AddFood({ meal, onAdd, onClose }) {
  const { diet, customFoods, save } = useStore();
  const [view, setView] = useState("search"); // search | amount | quick | custom | barcode
  const [query, setQuery] = useState("");
  const [food, setFood] = useState(null);
  const all = useMemo(() => [...customFoods, ...FOODS], [customFoods]);
  const results = useMemo(() => searchFoods(all, query), [all, query]);
  // Foods eaten in the last two weeks, most often first.
  const recent = useMemo(() => {
    const counts = {};
    for (const key of Object.keys(diet).sort().slice(-14)) for (const f of Object.values(diet[key].meals || {}).flat()) counts[f.foodId] = (counts[f.foodId] || 0) + 1;
    return all.filter((f) => counts[f.id]).sort((a, b) => counts[b.id] - counts[a.id]).slice(0, 12);
  }, [diet, all]);
  const shown = query.trim() ? results : recent;
  const choose = (f) => { setFood(f); setView("amount"); };
  const back = <button className="-ml-2 mb-3 flex min-h-[44px] items-center gap-1 px-2 text-sm font-semibold text-muted" onClick={() => setView("search")}><ChevronLeft size={18} aria-hidden /> Back to search</button>;

  return (
    <Sheet title={view === "amount" ? food.name : `Add to ${meal.toLowerCase()}`} onClose={onClose}>
      <div className="min-h-[60dvh]">
        {view === "search" && (
          <>
            <SearchBox label="Search foods" placeholder="Banana, roti, chicken…" value={query} onChange={setQuery} />
            <div className="my-3 grid grid-cols-3 gap-2">
              {[["barcode", Barcode, "Barcode"], ["quick", Zap, "Quick add"], ["custom", PencilLine, "New food"]].map(([id, Icon, text]) => <button key={id} className="btn-soft !min-h-[44px] !px-2 text-sm" onClick={() => setView(id)}><Icon size={17} aria-hidden /> {text}</button>)}
            </div>
            {!query.trim() && recent.length > 0 && <p className="mb-1 px-3 text-sm font-semibold text-muted">Eaten recently</p>}
            <ul>{shown.map((f) => <li key={f.id}><button className="row" onClick={() => choose(f)}><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{f.name}</span><span className="block text-sm text-muted">{f.servings[0][0]} · {Math.round(f.n[1] * f.servings[0][1] / 100)} g protein</span></span><span className="num text-lg">{Math.round(f.n[0] * f.servings[0][1] / 100)}<span className="text-sm text-muted"> kcal</span></span></button></li>)}</ul>
            {query.trim() && !results.length && <p className="py-8 text-center text-muted">No match for “{query}”. Look up its barcode, or add it as a new food.</p>}
          </>
        )}
        {view === "amount" && <>{back}<Amount food={food} onAdd={onAdd} /></>}
        {view === "quick" && <>{back}<QuickAdd onAdd={onAdd} /></>}
        {view === "custom" && <>{back}<CustomFood name={query} onSave={(f) => { save("customFoods", f, f.id); choose(f); }} /></>}
        {view === "barcode" && <>{back}<BarcodeLookup known={customFoods} onFound={(f) => { if (!customFoods.some((c) => c.id === f.id)) save("customFoods", f, f.id); choose(f); }} /></>}
      </div>
    </Sheet>
  );
}

function Amount({ food, onAdd, start = { quantity: "1", serving: 0 }, action = "Add food" }) {
  const [quantity, setQuantity] = useState(start.quantity);
  const [serving, setServing] = useState(start.serving);
  const byGram = serving === -1;
  const [name, grams] = byGram ? ["g", 1] : food.servings[serving];
  const result = calculateNutrition(food, quantity, grams, name);
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (result) onAdd(result); }}>
      <div className="grid grid-cols-[100px_1fr] gap-3">
        <Field label="Amount"><input inputMode="decimal" className="field num text-xl" value={quantity} onFocus={(e) => e.target.select()} onChange={(e) => setQuantity(dec(e.target.value))} /></Field>
        <Field label="Serving"><select className="field" value={serving} onChange={(e) => { const s = Number(e.target.value); setServing(s); setQuantity(s === -1 ? "100" : "1"); }}>{food.servings.map(([n, g], i) => <option key={n} value={i}>{/^\d+ g$/.test(n) ? n : `${n} (${g} g)`}</option>)}<option value={-1}>grams</option></select></Field>
      </div>
      <dl className="grid grid-cols-4 gap-2 rounded-2xl bg-raised p-4 text-center" aria-live="polite">
        {[["kcal", "calories"], ["protein", "protein"], ["carbs", "carbs"], ["fat", "fat"]].map(([l, k]) => <div key={k} className="flex flex-col-reverse"><dt className="text-xs text-muted">{l}</dt><dd className="num text-2xl">{result ? Math.round(result[k]) : "–"}</dd></div>)}
      </dl>
      <button className="btn-primary w-full" disabled={!result}>{action}</button>
      {food.category === "Open Food Facts" && <p className="text-sm text-muted">Product data from Open Food Facts, available under the Open Database License. Check it against the label.</p>}
    </form>
  );
}

function QuickAdd({ onAdd }) {
  const [f, setF] = useState({ name: "" });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onAdd({ id: newId(), foodId: "quick", name: f.name.trim() || "Quick add", ...Object.fromEntries(N.map(([k]) => [k, Number(f[k]) || 0])) }); }}>
      <Field label="Name (optional)"><input className="field" maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">{N.slice(0, 4).map(([k, l]) => <Field key={k} label={l}><input inputMode="decimal" className="field num text-lg" value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: dec(e.target.value) })} /></Field>)}</div>
      <button className="btn-primary w-full" disabled={!Number(f.calories)}>Add</button>
    </form>
  );
}

function CustomFood({ name, onSave }) {
  const [f, setF] = useState({ name, serving: "100" });
  const g = Number(f.serving);
  const submit = (e) => {
    e.preventDefault();
    const per100 = N.map(([k]) => Math.round(((Number(f[k]) || 0) / g) * 1000) / 10);
    onSave({ id: `my-${newId()}`, name: f.name.trim(), category: "My foods", aliases: [], servings: g === 100 ? [["100 g", 100]] : [["1 serving", g], ["100 g", 100]], n: per100 });
  };
  return (
    <form className="space-y-4" onSubmit={submit}>
      <Field label="Food name"><input className="field" required maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Serving size, g" hint="Enter the values below for this amount."><input inputMode="decimal" className="field num text-lg" value={f.serving} onChange={(e) => setF({ ...f, serving: dec(e.target.value) })} /></Field>
      <div className="grid grid-cols-2 gap-3">{N.map(([k, l]) => <Field key={k} label={l}><input inputMode="decimal" className="field num text-lg" value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: dec(e.target.value) })} /></Field>)}</div>
      <button className="btn-primary w-full" disabled={!f.name.trim() || !(g > 0) || !Number(f.calories)}>Save food</button>
    </form>
  );
}

function BarcodeLookup({ known, onFound }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [camera, setCamera] = useState(Boolean(navigator.mediaDevices?.getUserMedia));
  const find = async (digits) => {
    setCode(digits);
    setBusy(true);
    setError("");
    try {
      // Products looked up before are kept, so they work without a connection.
      onFound(known.find((f) => f.id === `off-${digits}`) || (await lookupBarcode(digits)));
    } catch (err) {
      setError(err.message);
      setBusy(false);
      setCamera(false);
    }
  };
  const cameraFailed = useCallback((message) => {
    setCamera(false);
    setError(message);
  }, []);
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); find(code); }}>
      {camera && !busy && <Suspense fallback={<Spinner />}><Scanner onCode={find} onFail={cameraFailed} /></Suspense>}
      <Field label={camera ? "Or type the number under it" : "Number under the barcode"} error={error} hint="Only this number is sent, to the Open Food Facts database."><input inputMode="numeric" className="field num text-xl" maxLength={14} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></Field>
      <button className="btn-primary w-full" disabled={busy || code.length < 8}>{busy ? "Looking it up…" : "Look up product"}</button>
      {!camera && navigator.mediaDevices?.getUserMedia && !busy && <button type="button" className="btn-soft w-full" onClick={() => { setError(""); setCamera(true); }}>Scan with the camera</button>}
    </form>
  );
}
