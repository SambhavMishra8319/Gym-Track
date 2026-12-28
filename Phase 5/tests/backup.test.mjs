import test from "node:test";
import assert from "node:assert/strict";
import { createBackup, mergeWrites, parseBackup } from "../src/lib/backup.js";
import { workoutsToCsv } from "../src/lib/export.js";
import { productToFood } from "../src/utils/foodSearch.js";
import * as T from "../src/lib/training.js";
import { toDisplay, toKg } from "../src/lib/units.js";

const app = { name: "GymTrack", version: "1" };
const food = (id, calories = 100) => ({ id, name: id, calories, protein: 1, carbs: 1, fat: 1, fiber: 0 });
const raw = {
  workouts: { w1: { date: "2026-01-01", exercises: [{ name: "Squat", sets: [{ weight: 100, reps: 5 }] }] } },
  templates: {}, weights: { b1: { date: "2026-01-01", weight: 70 } }, bodyMetrics: {}, mindLogs: {},
  goals: { g1: { title: "Bench 80", uid: "someone" } },
  customFoods: { f1: { name: "Laddoo", n: [450, 7, 60, 20, 2], servings: [["1 piece", 40], ["100 g", 100]] } },
  diet: { "2026-01-01": { meals: { lunch: [food("a")] }, water: 1 } },
  settings: { preferences: { weightUnit: "lbs", onboarded: true, customExercises: [{ name: "Sled" }] } },
  profile: { me: { displayName: "Asha", email: "private@example.com" } },
};
const empty = Object.fromEntries(Object.keys(raw).map((k) => [k, {}]));
const apply = (state, writes) => writes.reduce((s, w) => ({ ...s, [w.name]: { ...s[w.name], [w.id]: { ...s[w.name][w.id], ...w.data } } }), state);

test("a backup restores completely into an empty account, and twice changes nothing", () => {
  const text = createBackup(raw, app);
  assert.ok(!text.includes("private@example.com"));
  const { data, count, skipped } = parseBackup(text);
  assert.deepEqual([count, skipped], [5, 0]);
  const restored = apply(empty, mergeWrites(empty, data));
  for (const c of ["workouts", "weights", "customFoods"]) assert.deepEqual(restored[c], raw[c]);
  assert.equal(restored.settings.preferences.weightUnit, "lbs");
  assert.equal(restored.goals.g1.uid, undefined); // ownership is never taken from a file
  assert.equal(mergeWrites(restored, data).length, 0);
});

test("restoring never replaces what is already there", () => {
  const mine = { ...empty, weights: { b1: { date: "2026-01-01", weight: 99 } }, settings: { preferences: { onboarded: true, weightUnit: "kg", customExercises: [{ name: "Yoke" }] } }, profile: { me: { displayName: "Me" } } };
  const after = apply(mine, mergeWrites(mine, raw));
  assert.equal(after.weights.b1.weight, 99);
  assert.equal(after.settings.preferences.weightUnit, "kg");
  assert.deepEqual(after.settings.preferences.customExercises.map((e) => e.name), ["Yoke", "Sled"]);
  assert.equal(after.profile.me.displayName, "Me");
});

test("the same day logged as a guest and in the account is combined", () => {
  const mine = { ...empty, diet: { "2026-01-01": { meals: { lunch: [food("b", 200)] }, water: 0.5 } } };
  const day = apply(mine, mergeWrites(mine, raw)).diet["2026-01-01"];
  assert.deepEqual(day.meals.lunch.map((f) => f.id), ["b", "a"]);
  assert.equal(day.water, 1);
  assert.equal(day.totals.calories, 300);
});

test("bad backups are refused, damaged entries are counted", () => {
  for (const text of ["", "not json", "[]", "null", '{"hello":1}', '{"workouts":[]}']) assert.throws(() => parseBackup(text), /isn't a GymTrack backup/);
  const { data, count, skipped } = parseBackup(JSON.stringify({
    workouts: { ok: raw.workouts.w1, "../evil/path": raw.workouts.w1, __x__: raw.workouts.w1, a: null, b: { date: "2026-01-01", exercises: "no" }, c: { date: "x", exercises: [] } },
    diet: { yesterday: { meals: {} }, "2026-01-02": { meals: { lunch: "soup" } } },
    customFoods: { f: { name: "x", n: [1, 2], servings: [] } },
  }));
  assert.deepEqual(Object.keys(data.workouts), ["ok"]);
  assert.deepEqual([count, skipped], [1, 8]);
});

test("warm-ups are logged but never counted", () => {
  const w = (date, ...sets) => ({ id: date, date, createdAt: date, exercises: [{ name: "Squat", sets }] });
  const one = w("2026-01-01", { weight: 200, reps: 5, warmup: true }, { weight: 100, reps: 5 });
  assert.deepEqual([T.summarize(one).sets, T.summarize(one).volume], [1, 500]);
  assert.equal(T.bestOf(T.buildHistory([one]).get("Squat")).weight, 100);
  assert.equal(T.findRecords(w("2026-01-02", { weight: 150, reps: 5, warmup: true }), [one]).length, 0);
  assert.equal(T.muscleSets([one], "2026-01-01")[0].sets, 1);
  assert.match(workoutsToCsv([one]), /Warm-up,200/);
});

test("suggestions in pounds step by whole plates", () => {
  const lb = (n) => toKg(n, "lbs");
  const s = T.buildHistory([{ id: 1, date: "2026-01-01", createdAt: "1", exercises: [{ name: "Squat", sets: [{ weight: lb(135), reps: 8 }] }] }]).get("Squat").sessions[0];
  assert.equal(toDisplay(T.suggestNext(s, "8", "lbs"), "lbs"), "140");
});

test("CSV cells can't run as spreadsheet formulas", () => {
  assert.match(workoutsToCsv([{ date: "2026-01-01", name: "=cmd()", exercises: [{ name: "Squat", sets: [{ reps: 1 }] }] }]), /'=cmd\(\)/);
});

test("scanned products", () => {
  const p = (nutriments, extra) => ({ product: { product_name: "Bar", brands: "Acme,Other", nutriments, ...extra } });
  assert.deepEqual(productToFood("12345678", p({ "energy-kcal_100g": 410.4, proteins_100g: 30 }, { serving_quantity: "60" })), {
    id: "off-12345678", name: "Acme Bar", category: "Open Food Facts", aliases: [], servings: [["1 serving", 60], ["100 g", 100]], n: [410, 30, 0, 0, 0],
  });
  assert.equal(productToFood("12345678", p({ energy_100g: 1000 })).n[0], 239);
  assert.throws(() => productToFood("1", p({})), /isn't in the database/);
  assert.throws(() => productToFood("1", null), /isn't in the database/);
});

test("a backup from another account doesn't clash with that account's goals", () => {
  const writes = mergeWrites(empty, raw, "abcdefghijklmnop");
  const goal = writes.find((w) => w.name === "goals");
  assert.equal(goal.id, "g1-abcdefghij");
  assert.ok(!mergeWrites(apply(empty, writes), raw, "abcdefghijklmnop").some((w) => w.name === "goals"));
});
