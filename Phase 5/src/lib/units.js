// Weights are always stored in kilograms; the unit setting only affects input and display.
const KG_PER_LB = 0.45359237;

export const isNumeric = (v) => v !== "" && v !== null && v !== undefined && Number.isFinite(Number(v));
const trim = (n, places = 1) => String(Math.round(n * 10 ** places) / 10 ** places);

/** Stored kg -> what the user sees. Free text from old logs ("body", "20/20") passes through. */
export function toDisplay(kg, unit) {
  if (!isNumeric(kg)) return kg ? String(kg) : "";
  return unit === "lbs" ? trim(Number(kg) / KG_PER_LB) : trim(Number(kg), 2);
}

/** What the user typed -> stored kg. */
export function toKg(value, unit) {
  if (!isNumeric(value)) return value ? String(value) : "";
  return unit === "lbs" ? Math.round(Number(value) * KG_PER_LB * 1000) / 1000 : Number(value);
}

export const withUnit = (kg, unit) => (isNumeric(kg) ? `${toDisplay(kg, unit)} ${unit}` : String(kg || "–"));

/** Large totals: 12,480 kg -> "12.5k". */
export function compact(n) {
  const v = Number(n) || 0;
  if (v >= 1e6) return `${trim(v / 1e6)}M`;
  if (v >= 10000) return `${trim(v / 1000)}k`;
  return Math.round(v).toLocaleString();
}
export const volumeIn = (kg, unit) => (unit === "lbs" ? kg / KG_PER_LB : kg);

export const PLATES = {
  kg: { bars: [20, 15, 10], sizes: [25, 20, 15, 10, 5, 2.5, 1.25] },
  lbs: { bars: [45, 35, 25], sizes: [45, 35, 25, 10, 5, 2.5] },
};

/** Plates for one side of the bar, heaviest first, plus whatever could not be matched. */
export function platesFor(total, bar, sizes) {
  let side = Math.round(((Number(total) || 0) - bar) * 500) / 1000;
  const plates = [];
  if (side <= 0) return { plates, leftover: 0 };
  for (const size of sizes) {
    while (side + 1e-9 >= size) {
      plates.push(size);
      side = Math.round((side - size) * 1000) / 1000;
    }
  }
  return { plates, leftover: Math.round(side * 2 * 100) / 100 };
}
