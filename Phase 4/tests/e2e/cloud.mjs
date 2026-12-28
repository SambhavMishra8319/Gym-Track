// Accounts, sync and security rules, against the local Firebase emulator. Never touches the live project.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { day, launch, seed, SHOTS, sleep, suite, until } from "./helpers.mjs";

const FS = "http://127.0.0.1:8088/v1/projects/demo-gymtrack/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts";
const call = async (url, body, token, method = body ? "POST" : "GET") => {
  const r = await fetch(url, { method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const value = (v) => (v === null ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(value) } } : typeof v === "object" ? { mapValue: { fields: fields(v) } } : typeof v === "number" ? { doubleValue: v } : typeof v === "boolean" ? { booleanValue: v } : { stringValue: v });
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, value(v)]));
const put = (path, data, token = "owner") => call(`${FS}/${path}`, { fields: fields(data) }, token, "PATCH");
const docs = async (path) => (await call(`${FS}/${path}?pageSize=300`, null, "owner")).body.documents || [];
const signUp = async (email) => (await call(`${AUTH}:signUp?key=demo`, { email, password: "password1", returnSecureToken: true })).body;
const signIn = (email, password = "password1") => call(`${AUTH}:signInWithPassword?key=demo`, { email, password, returnSecureToken: true });
const stamp = Date.now().toString(36);
const mail = (x) => `${x}${stamp}@example.com`;
const login = async ({ go, fill, tap }, email) => { await go("/login"); await fill("Email", email); await fill("Password", "password1"); await tap("Log in"); };
const databases = (p) => p.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => n.startsWith("firestore/")));
const NETWORK = /ERR_FAILED|ERR_INTERNET|Could not reach Cloud Firestore|WebChannel|400 \(Bad Request\)|emulator/i;

const scenarios = {
  "guest becomes an account, works offline, deletes everything": { ignore: NETWORK, fn: async (u) => {
    const { p, tap, fill, see, go } = u; const email = mail("a");
    await go("/"); await tap("Try it without"); await tap("Continue"); await tap("Continue"); await tap("Skip for now"); await see("Your week");
    await go("/progress?tab=body"); await tap("Log weight"); await fill("Weight", "70"); await tap("Save");
    await go("/settings"); await tap("Create an account"); await see("will move into your new account"); await fill("Name", "Mig"); await fill("Email", email); await fill("Password", "short"); await tap("Create account"); await see("at least 8"); await fill("Password", "password1"); await tap("Create account"); await see("Your guest workouts are now in your account");
    const uid = (await signIn(email)).body.localId; assert.equal((await docs(`users/${uid}/weights`)).length, 1); await until(() => p.evaluate(() => !localStorage["gymtrack:guest:weights"]), "guest copy cleared");
    await p.setOfflineMode(true); await tap("Add goal"); await fill("Goal", "Offline goal"); await tap("Add goal"); await see("Offline goal"); await tap("Add 250 ml"); await p.setOfflineMode(false);
    await until(async () => (await docs(`diet_logs/${uid}/logs`)).length === 1 && (await docs("goals")).some((d) => d.fields.uid.stringValue === uid), "offline changes uploaded", 20000);
    await go("/settings"); await tap("Delete account"); await fill("Your password", "wrongpass"); await tap("Delete account and"); await see("isn't right"); await fill("Your password", "password1"); await tap("Delete account and"); await see("Log in");
    for (const c of ["weights", "settings", "workouts", "customFoods"]) assert.equal((await docs(`users/${uid}/${c}`)).length, 0, c);
    assert.equal((await docs(`diet_logs/${uid}/logs`)).length, 0); assert.ok(!(await docs("goals")).some((d) => d.fields.uid.stringValue === uid)); assert.equal((await call(`${FS}/users/${uid}`, null, "owner")).status, 404); assert.ok((await signIn(email)).status >= 400);
  } },
  "version 1 account keeps its data": { ignore: NETWORK, fn: async (u) => {
    const { fill, tap, see, go } = u; const email = mail("v1"); const { localId: uid } = await signUp(email);
    await Promise.all([put(`users/${uid}`, { displayName: "Old User", email }), put(`users/${uid}/workouts/w1`, { date: "2026-06-01", createdAt: "2026-06-01T10:00:00.000Z", exercises: [{ name: "Squat", sets: [{ reps: 5, weight: "100" }] }] }), put(`users/${uid}/settings/preferences`, { weightUnit: "lbs", goal: "strength" }), put(`goals/v1${stamp}`, { uid, title: "Old goal", description: "", targetDate: "2026-12-31" }), put(`users/${uid}/templates/t1`, { name: "My old plan", exercises: [{ name: "Squat", sets: [{ reps: "5", weight: "" }] }] })]);
    await go("/login"); await fill("Email", email); await fill("Password", "nope12345"); await tap("Log in"); await see("don't match"); await fill("Password", "password1"); await tap("Log in"); await see("Hi, Old"); await see("Old goal"); await go("/pr"); await see("220.5 lbs"); await go("/templates"); await see("My old plan");
  } },
  "custom foods sync": { ignore: NETWORK, fn: async (u) => {
    const { p, tap, fill, see, go } = u; const email = mail("food"); const { localId: uid } = await signUp(email); await put(`users/${uid}/settings/preferences`, { onboarded: true });
    await login(u, email); await see("Your week"); await go("/diet"); await tap("Add food to lunch"); await tap("New food"); await fill("Food name", "Laddoo"); await fill("Serving size", "40"); await fill("Calories", "180"); await tap("Save food"); await tap("Add food"); await see("Laddoo added");
    await until(async () => (await docs(`users/${uid}/customFoods`)).length === 1, "custom food uploaded"); await p.reload({ waitUntil: "load" }); await tap("Add food to dinner"); await fill("Search foods", "laddoo"); await tap("Laddoo"); await see("1 serving (40 g)");
  } },
  "guest data joins an existing account without losing either": { data: { ...seed(20), customFoods: { mine: { name: "Guest food", category: "My foods", aliases: [], servings: [["1 bowl", 200]], n: [100, 5, 10, 3, 1] } }, diet: { [day(0)]: { date: day(0), water: 1, meals: { lunch: [{ id: "g", foodId: "x", name: "Guest lunch", calories: 300 }] } } } }, ignore: NETWORK, fn: async (u) => {
    const { p, tap, fill, see, go } = u; const email = mail("join"); const { localId: uid } = await signUp(email);
    await put(`users/${uid}/settings/preferences`, { onboarded: true, weightUnit: "lbs", weeklyGoal: 6 }); await put(`diet_logs/${uid}/logs/${day(0)}`, { date: day(0), water: 0.5, meals: { lunch: [{ id: "acc", foodId: "y", name: "Account lunch", calories: 400 }] } });
    await go("/add"); await tap("Empty workout"); await fill("Workout name", "Half done"); await go("/settings"); await tap("Create an account"); await tap("Log in"); await see("the account you log in to"); await fill("Email", email); await fill("Password", "password1"); await tap("Log in"); await see("Your guest workouts are now in your account");
    await go("/diet"); await see("Guest lunch"); await see("Account lunch"); await go("/add"); await until(() => p.evaluate(() => document.querySelector('input[aria-label="Workout name"]')?.value === "Half done"), "workout in progress carried over");
    assert.equal((await docs(`users/${uid}/customFoods`)).length, 1); const prefs = (await call(`${FS}/users/${uid}/settings/preferences`, null, "owner")).body.fields; assert.equal(prefs.weightUnit.stringValue, "lbs"); assert.equal(Number(prefs.weeklyGoal.doubleValue ?? prefs.weeklyGoal.integerValue), 6);
  } },
  "no signal on a new device never looks like an empty account": { ignore: NETWORK, fn: async (u) => {
    const { p, see, unseen, tap, go } = u; const email = mail("far"); const { localId: uid } = await signUp(email); await put(`users/${uid}/settings/preferences`, { onboarded: true, weeklyGoal: 6 });
    let blocked = true; await p.setRequestInterception(true); p.on("request", (r) => (blocked && r.url().includes(":8088") ? r.abort() : r.continue()));
    await login(u, email); await see("Can't reach your account"); await unseen("Welcome to"); await sleep(9000); await unseen("Welcome to"); blocked = false; await tap("Try again"); await see("0 of 6 days"); await go("/");
  } },
  "backup moves to a different account": { ignore: NETWORK, fn: async (u) => {
    const { p, tap, see, go } = u; const [from, to] = await Promise.all([signUp(mail("from")), signUp(mail("to"))]); const id = `shared${stamp}`;
    await put(`goals/${id}`, { uid: from.localId, title: "Row 2 km" }); await put(`users/${to.localId}/settings/preferences`, { onboarded: true }); writeFileSync(`${SHOTS}/move.json`, JSON.stringify({ goals: { [id]: { uid: from.localId, title: "Row 2 km" } }, customFoods: { f: { name: "Bar", n: [1, 2, 3, 4, 5], servings: [["1 bar", 60]] } } }));
    await login(u, mail("to")); await see("Your week"); await go("/settings"); await (await p.waitForSelector('input[aria-label="Backup file"]')).uploadFile(`${SHOTS}/move.json`); await tap("Restore"); await see("Restored 2 entries"); await go("/"); await see("Row 2 km");
    assert.equal((await docs("goals")).filter((d) => d.fields.title?.stringValue === "Row 2 km" && d.fields.uid.stringValue === to.localId).length, 1);
  } },
  "logging out clears the device": { ignore: NETWORK, fn: async (u) => {
    const { p, see, tap, go } = u; const email = mail("out"); const { localId: uid } = await signUp(email); await put(`users/${uid}/settings/preferences`, { onboarded: true }); await put(`users/${uid}/weights/b`, { date: day(0), weight: 70 });
    await login(u, email); await see("Your week"); assert.equal((await databases(p)).length, 1); await go("/settings"); await see("Confirm your email"); await tap("Change password"); await see("was sent to"); await tap("Log out"); await tap("Log out"); await see("Forgot password"); await until(async () => (await databases(p)).length === 0, "offline copy removed");
    await login(u, email); await see("Your week");
  } },
  "password reset": { ignore: NETWORK, fn: async ({ tap, fill, see, go }) => {
    const email = mail("reset"); await signUp(email); await go("/login"); await tap("Forgot password"); await see("Enter your email above"); await fill("Email", email); await tap("Forgot password"); await see("a reset link is on its way");
    const { oobCodes } = (await call("http://127.0.0.1:9099/emulator/v1/projects/demo-gymtrack/oobCodes", null, "owner")).body; const code = oobCodes.filter((c) => c.email === email && c.requestType === "PASSWORD_RESET").at(-1); assert.ok(code);
    assert.equal((await call(`${AUTH}:resetPassword?key=demo`, { oobCode: code.oobCode, newPassword: "brandnew1" })).status, 200); await fill("Password", "brandnew1"); await tap("Log in"); await see("Welcome to");
  } },
  "security rules keep people apart": { fn: async () => {
    const [a, b] = await Promise.all([signUp(mail("ra")), signUp(mail("rb"))]); const A = a.localId; const goal = `goals/r${stamp}`;
    for (const path of [`users/${A}`, `users/${A}/workouts/x`, `diet_logs/${A}/logs/2026-01-01`, goal]) assert.equal((await put(path, { uid: A }, a.idToken)).status, 200, `own ${path}`);
    for (const token of [b.idToken, null]) {
      for (const path of [`users/${A}`, `users/${A}/workouts/x`, `users/${A}/settings/preferences`, `diet_logs/${A}/logs/2026-01-01`, goal]) {
        assert.equal((await call(`${FS}/${path}`, null, token)).status, 403, `read ${path}`); assert.equal((await put(path, { uid: A, hacked: "1" }, token)).status, 403, `write ${path}`); assert.equal((await call(`${FS}/${path}`, null, token, "DELETE")).status, 403, `delete ${path}`);
      }
      for (const list of ["goals", "users", `users/${A}/workouts`]) assert.equal((await call(`${FS}/${list}`, null, token)).status, 403, `list ${list}`);
    }
    assert.equal((await call(`${FS}/${goal}?updateMask.fieldPaths=uid`, { fields: fields({ uid: b.localId }) }, a.idToken, "PATCH")).status, 403, "giving a goal away"); assert.equal((await put(`goals/n${stamp}`, { uid: A, title: "x" }, b.idToken)).status, 403, "creating for someone else"); assert.equal((await put("somewhere/else", { a: 1 }, a.idToken)).status, 403, "unknown collections");
  } },
};
export default async function run() {
  const b = await launch(); const ok = await suite("account", b, scenarios, 4); await b.close(); return ok;
}
