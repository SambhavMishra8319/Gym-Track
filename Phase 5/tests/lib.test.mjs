import * as S from "../src/lib/superset.js";
import { workoutsToCsv } from "../src/lib/export.js";
import { restStep } from "../src/lib/rest.js";
import test from "node:test";
import assert from "node:assert/strict";
import { addDays, fromKey, toKey, weekStart, clock } from "../src/lib/dates.js";
import { toDisplay, toKg, platesFor, PLATES } from "../src/lib/units.js";
import * as T from "../src/lib/training.js";
import { EXERCISE_DATABASE, MUSCLE_GROUPS, cleanExerciseText, findExercise } from "../src/data/exerciseDatabase.js";
import { workoutPlans, PROGRAMS } from "../src/data/workoutPlans.js";
import { FOODS } from "../src/data/foodLibrary.js";
import { calculateTargets, calculateNutrition } from "../src/utils/nutrition.js";
import { searchFoods } from "../src/utils/foodSearch.js";

const W = (date, name, ...sets) => ({ id: date + name, date, createdAt: date, exercises: [{ name, sets: sets.map(([weight, reps]) => ({ weight, reps })) }] });

test("dates stay on the local calendar", () => {
  assert.equal(toKey(new Date(2026, 0, 5, 0, 30)), "2026-01-05");
  assert.equal(addDays("2026-02-28", 1), "2026-03-01");
  assert.equal(weekStart("2026-12-20"), "2026-12-14"); // Sunday belongs to the week that began Monday
  assert.equal(toKey(fromKey("2026-12-22")), "2026-12-22");
  assert.equal(clock(3725), "1:02:05");
});

test("weights survive a round trip through pounds", () => {
  for (const lb of [2.5, 45, 135, 137.5, 225, 405]) assert.equal(toDisplay(toKg(lb, "lbs"), "lbs"), String(lb));
  assert.equal(toDisplay("body", "lbs"), "body");
  assert.equal(toKg("", "kg"), "");
});

test("plates", () => {
  assert.deepEqual(platesFor(100, 20, PLATES.kg.sizes), { plates: [25, 15], leftover: 0 });
  assert.deepEqual(platesFor(63, 20, PLATES.kg.sizes), { plates: [20, 1.25], leftover: 0.5 });
  assert.deepEqual(platesFor(10, 20, PLATES.kg.sizes).plates, []);
});

test("legacy weight text", () => {
  assert.equal(T.parseWeight("body"), 0);
  assert.equal(T.parseWeight("20/20"), 40);
  assert.equal(T.parseWeight("62.5"), 62.5);
});

test("records compare with earlier sessions only, and a first session is a baseline", () => {
  const past = [W("2026-01-01", "Bench Press", [60, 8])];
  assert.equal(T.findRecords(W("2026-01-02", "Flat Bench Press", [62.5, 5]), past)[0].kind, "weight");
  assert.equal(T.findRecords(W("2026-01-02", "Flat Bench Press", [60, 10]), past)[0].kind, "e1rm");
  assert.equal(T.findRecords(W("2026-01-02", "Flat Bench Press", [60, 8]), past).length, 0);
  assert.equal(T.findRecords(W("2026-01-02", "Squat", [100, 5]), past).length, 0);
});

test("suggestion needs every top set at target", () => {
  const s = (...sets) => T.buildHistory([W("2026-01-01", "Squat", ...sets)]).get("Squat").sessions[0];
  assert.equal(T.suggestNext(s([80, 8], [80, 8]), "8"), 82.5);
  assert.equal(T.suggestNext(s([80, 8], [80, 6]), "8"), null);
});

test("streaks: two sessions in a day count once, today may still be empty", () => {
  const ws = ["2026-12-19", "2026-12-20", "2026-12-20", "2026-12-21"].map((d, i) => ({ ...W(d, "Squat", [1, 1]), id: i }));
  const s = T.streaks(ws, 3, "2026-12-22");
  assert.equal(s.current, 3);
  assert.equal(s.longest, 3);
  const old = ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04"].map((d) => W(d, "Squat", [1, 1]));
  assert.equal(T.streaks(old, 3, "2026-12-22").longest, 4);
  assert.equal(T.streaks(old, 3, "2026-12-22").current, 0);
});

test("weekly streak ignores the unfinished current week", () => {
  const ws = ["2026-12-07", "2026-12-09", "2026-12-14", "2026-12-16", "2026-12-21"].map((d) => W(d, "Squat", [1, 1]));
  assert.equal(T.streaks(ws, 2, "2026-12-22").weeks, 2);
});

test("rest: hidden app leaves the alert to the notification, visible app rings once and closes", () => {
  const quiet = { ring: false, sound: false, close: false };
  assert.deepEqual(restStep({ left: 5, hidden: false, rang: false }), quiet);
  assert.deepEqual(restStep({ left: -20, hidden: true, rang: false }), quiet);
  assert.deepEqual(restStep({ left: 0, hidden: false, rang: false }), { ring: true, sound: true, close: false });
  assert.deepEqual(restStep({ left: -1, hidden: false, rang: true }), quiet);
  assert.deepEqual(restStep({ left: -4, hidden: false, rang: true }), { ring: false, sound: false, close: true });
  assert.deepEqual(restStep({ left: -60, hidden: false, rang: false }), { ring: true, sound: false, close: true });
});
test("weekly totals", () => {
  const rows = T.weeklyTotals([W("2026-12-21", "Squat", [100, 5], [100, 5])], 4, "2026-12-22");
  assert.equal(rows.length, 4);
  assert.equal(rows.at(-1).volume, 1000);
});

test("exercise data is consistent", () => {
  const seen = new Map();
  for (const e of EXERCISE_DATABASE) {
    assert.ok(MUSCLE_GROUPS.includes(e.muscleGroup) && T.FIELDS[e.type] && e.cue, e.name);
    assert.equal(findExercise(e.name)?.name, e.name);
    for (const a of e.aliases.map(cleanExerciseText)) {
      assert.ok(!seen.has(a) || seen.get(a) === e.name, `alias "${a}" on ${e.name} and ${seen.get(a)}`);
      seen.set(a, e.name);
    }
  }
  for (const p of workoutPlans) {
    assert.ok(PROGRAMS.some((g) => g.id === p.program));
    for (const e of p.exercises) assert.ok(findExercise(e.name), `${p.name}: ${e.name}`);
  }
});

test("food calories agree with their macros", () => {
  assert.equal(new Set(FOODS.map((f) => f.id)).size, FOODS.length);
  for (const f of FOODS) {
    const [k, p, c, fat, fibre] = f.n;
    if (["beer", "black-coffee"].includes(f.id)) continue; // alcohol is not a macro
    const est = p * 4 + (c - fibre) * 4 + fibre * 2 + fat * 9;
    assert.ok(Math.abs(est - k) <= Math.max(12, k * 0.13), `${f.name}: ${k} vs ${Math.round(est)}`);
    assert.ok(f.servings.every(([n, g]) => n && g > 0), f.name);
  }
});

test("food search and nutrition", () => {
  assert.equal(searchFoods(FOODS, "chapati")[0].name, "Roti");
  assert.equal(searchFoods(FOODS, "banana")[0].name, "Banana");
  const roti = searchFoods(FOODS, "roti")[0];
  assert.equal(calculateNutrition(roti, 2, 40, "1 roti").calories, 238);
  assert.equal(calculateNutrition(roti, 0, 40), null);
});

test("targets are sane and refuse bad input", () => {
  const t = calculateTargets({ sex: "male", age: 25, height: 175, weight: 70, activity: "moderate", goal: "build muscle" });
  assert.ok(t.calories > 2600 && t.calories < 3000);
  assert.ok(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.calories) < 15);
  assert.equal(calculateTargets({ sex: "male", age: 12, height: 150, weight: 40 }), null);
  assert.ok(calculateTargets({ sex: "female", age: 60, height: 150, weight: 40, activity: "sedentary", goal: "lose fat" }).calories >= 1200);
});

test("a drop set is one set, with every step counted", () => {
  const drop = { weight: 17, reps: 15, drops: [{ weight: 15, reps: 10 }, { weight: 10, reps: 6 }] };
  const w = (date, ...sets) => ({ id: date, date, createdAt: date, exercises: [{ name: "Flat Bench Press", sets }] });
  const one = w("2026-12-28", drop, drop);
  const total = T.summarize(one);
  assert.deepEqual([total.sets, total.reps, total.volume], [2, 62, 2 * (17 * 15 + 150 + 60)]);
  assert.equal(T.muscleSets([one], "2026-12-01")[0].sets, 2);
  assert.equal(T.formatSet(drop, "strength", "kg"), "17 kg × 15 → 15 kg × 10 → 10 kg × 6");
  assert.equal(T.bestOf(T.buildHistory([one]).get("Flat Bench Press")).weight, 17);
  const record = T.findRecords(w("2026-12-29", { ...drop, weight: 20 }), [one])[0];
  assert.equal(T.formatSet(record.set, "strength", "kg"), "20 kg × 15");
  assert.equal(T.summarize(w("2026-12-29", { ...drop, warmup: true })).volume, 0);
  assert.equal(workoutsToCsv([one]).split("\r\n").length, 7);
  assert.match(workoutsToCsv([one]), /,1,Drop,15,10,/);
});

test("supersets: join, order, move, leave", () => {
  const list = ["A", "B", "C", "D"].map((name) => ({ name, sets: [{}, {}] }));
  const show = (l) => S.blocksOf(l).map((b) => b.map((e) => e.name).join("")).join(" ");
  const ac = S.joinSuperset(list, list[0], list[2], "x");
  assert.equal(show(ac), "AC B D");
  assert.equal(show(S.moveExercise(ac, ac[2], -1)), "B AC D");
  assert.equal(show(S.moveExercise(ac, ac[1], 1)), "B AC D");
  assert.equal(show(S.moveExercise(ac, ac[0], 1)), "CA B D");
  assert.equal(show(S.leaveSuperset(ac, ac[0])), "A C B D");
  assert.ok(S.leaveSuperset(ac, ac[0]).every((e) => !("superset" in e)));
  const three = S.joinSuperset(ac, ac[0], ac[3], "y");
  assert.equal(show(three), "ACD B");
  assert.equal(show(S.toggleLink(three, 0, "z")), "A CD B");
  assert.equal(show(S.toggleLink(three, 2, "z")), "ACDB");
  assert.equal(show(S.tidy(ac.filter((e) => e.name !== "C"))), "A B D");
});

test("supersets go round by round and rest after each round", () => {
  const ex = (name, done, superset) => ({ name, superset, sets: [0, 1].map((i) => ({ done: i < done })) });
  const list = [ex("A", 1, "x"), ex("B", 0, "x"), ex("C", 0)];
  assert.deepEqual([S.nextSet(list).ex.name, S.nextSet(list).index], ["B", 0]);
  assert.equal(S.endsRound(list, list[0], 0), false);
  assert.equal(S.endsRound(list, list[1], 0), true);
  assert.equal(S.endsRound(list, list[2], 0), true);
  assert.equal(S.nextSet([ex("A", 2)]), null);
});
