const r1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
export const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** food.n is [kcal, protein, carbs, fat, fibre] per 100 g. */
export function calculateNutrition(food, quantity, grams, servingName) {
  const total = Number(quantity) * Number(grams);
  if (!food || !(total > 0)) return null;
  const k = total / 100;
  const [kcal, p, c, f, fib] = food.n;
  return {
    id: newId(),
    foodId: food.id,
    name: food.name,
    category: food.category || "",
    quantity: Number(quantity),
    servingName,
    grams: r1(total),
    calories: Math.round(kcal * k),
    protein: r1(p * k),
    carbs: r1(c * k),
    fat: r1(f * k),
    fiber: r1(fib * k),
  };
}

export const getTotals = (foods = []) =>
  foods.reduce(
    (t, x) => ({
      calories: Math.round(t.calories + (x.calories || 0)),
      protein: r1(t.protein + (x.protein || 0)),
      carbs: r1(t.carbs + (x.carbs || 0)),
      fat: r1(t.fat + (x.fat || 0)),
      fiber: r1(t.fiber + (x.fiber || 0)),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  );
export const getMealTotals = getTotals;
export const getDailyTotals = (meals = {}) => getTotals(Object.values(meals).flat());

export const ACTIVITY = [
  ["sedentary", "Mostly sitting", 1.2],
  ["light", "Lightly active", 1.375],
  ["moderate", "Active most days", 1.55],
  ["high", "Physical job or daily sport", 1.725],
];
export const DEFAULT_TARGETS = { calories: 2200, protein: 130, carbs: 260, fat: 70, water: 3 };

/** Mifflin-St Jeor maintenance, shifted by goal. Never suggests below 1,500 / 1,200 kcal. */
export function calculateTargets({ sex, age, height, weight, activity, goal }) {
  const [a, h, w] = [age, height, weight].map(Number);
  if (!(a >= 18 && a <= 100 && h >= 120 && h <= 230 && w >= 35 && w <= 300)) return null;
  // Without a stated sex, use the midpoint of the two published constants.
  const constant = sex === "male" ? 5 : sex === "female" ? -161 : -78;
  const bmr = 10 * w + 6.25 * h - 5 * a + constant;
  const tdee = bmr * (ACTIVITY.find(([id]) => id === activity)?.[2] || 1.375);
  const factor = { "lose fat": 0.82, "build muscle": 1.08 }[goal] || 1;
  const calories = Math.round(Math.max(sex === "male" ? 1500 : 1200, tdee * factor) / 10) * 10;
  const protein = Math.round(Math.min(w * (goal === "endurance" ? 1.5 : 1.8), (calories * 0.35) / 4));
  const fat = Math.round((calories * 0.27) / 9);
  const carbs = Math.round((calories - protein * 4 - fat * 9) / 4);
  return { calories, protein, carbs, fat, water: Math.round(Math.min(4.5, Math.max(2, w * 0.035)) * 4) / 4 };
}
