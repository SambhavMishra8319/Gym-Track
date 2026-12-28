import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { APP, launch, day, seed, SHOTS, sleep, suite, until } from "./helpers.mjs";

const G = "gymtrack:guest:";
/** A video of a product barcode for Chrome's fake camera: raw YUV frames with EAN-13 bars drawn on them. */
function barcodeVideo(code, path) {
  const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
  const parity = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][code[0]];
  const flip = (s) => s.replace(/./g, (b) => 1 - b);
  const left = [...code.slice(1, 7)].map((d, i) => (parity[i] === "L" ? L[d] : [...flip(L[d])].reverse().join(""))).join("");
  const bars = `101${left}01010${[...code.slice(7)].map((d) => flip(L[d])).join("")}101`;
  const [w, h, module] = [640, 480, 4];
  const luma = Buffer.alloc(w * h, 235);
  const start = (w - bars.length * module) / 2;
  for (let y = 120; y < 360; y++) for (let x = 0; x < bars.length * module; x++) if (bars[Math.floor(x / module)] === "1") luma[y * w + start + x] = 16;
  const frame = (y) => Buffer.concat([Buffer.from("FRAME\n"), y, Buffer.alloc((w * h) / 2, 128)]);
  const empty = frame(Buffer.alloc(w * h, 180)); // like real life, the camera sees no barcode for the first two seconds
  writeFileSync(path, Buffer.concat([Buffer.from(`YUV4MPEG2 W${w} H${h} F10:1 Ip A1:1 C420jpeg\n`), ...Array(20).fill(empty), ...Array(20).fill(frame(luma))]));
}

const scenarios = {
  "first launch, setup and first workout": { fn: async ({ p, tap, fill, see, stored, go }) => {
    await go("/"); await tap("Try it without an account"); await fill("What should we call you", "Sam"); await tap("Pounds"); await tap("Continue"); await tap("Full Body Start"); await tap("Continue");
    await fill("Age", "15"); await fill("Height", "175"); await fill("Weight", "165"); await tap("Set targets"); await see("ages 18"); await fill("Age", "28"); await tap("Set targets"); await see("Hi, Sam");
    assert.equal((await stored(`${G}settings`)).preferences.weightUnit, "lbs");
    await go("/add"); await tap("Empty workout"); await tap("Add exercise"); await fill("Search exercises", "bench"); await tap("Flat Bench Press"); await tap("Set 1 done"); await see("Enter your reps first");
    await fill("Set 1 lbs", "135"); await fill("Set 1 Reps", "8"); await tap("Set 1 done"); await tap("Set 2 done"); await see("2/3 sets"); await see("Rest");
    await p.reload({ waitUntil: "load" }); await see("2/3 sets"); await tap("Finish"); await tap("Save 2 sets"); await see("Workout saved");
    const w = Object.values(await stored(`${G}workouts`))[0]; assert.equal(w.exercises[0].sets.length, 2); assert.ok(Math.abs(w.exercises[0].sets[1].weight - 61.235) < 0.01); assert.equal(await stored("gymtrack:draft:guest"), null);
  } },
  "plan, hints, record, edit old workout, delete": { data: seed(), fn: async ({ p, tap, fill, see, stored, go }) => {
    await go("/templates"); await tap("Monday Chest + Triceps A"); await tap("Start workout"); await see("You hit every rep last time"); await tap("Set 1 done"); assert.ok(await p.$('[aria-label="Heaviest ever"]'));
    await tap("Options for Flat Bench Press"); await tap("Plates for this weight"); await tap("Close"); await tap("Options for Flat Bench Press"); await tap("Move down"); await tap("Finish"); await tap("Save 1 set"); await see("New personal best");
    const before = (await stored(`${G}workouts`)).legacy;
    await go("/history/legacy"); await tap("Edit"); await see("Editing workout"); await tap("Save"); await fill("Notes", "edited"); await tap("Save changes"); await see("edited");
    const after = (await stored(`${G}workouts`)).legacy; assert.equal(after.exercises[0].sets[1].weight, "20/20"); assert.equal(after.exercises[1].sets[0].duration, "3 x 45 sec"); assert.equal(after.createdAt, before.createdAt);
    await tap("Delete"); await tap("Delete"); await sleep(300); assert.equal((await stored(`${G}workouts`)).legacy, undefined);
  } },
  "drop sets and supersets": { data: seed(), width: 360, fn: async ({ p, tap, fill, see, unseen, stored, go }) => {
    const shot = (n) => p.screenshot({ path: `${SHOTS}/superset-${n}.png`, fullPage: true });
    await go("/add"); await tap("Empty workout"); await tap("Add exercise"); await fill("Search exercises", "incline bench press"); await tap("Incline Bench Press");
    await fill("Set 1 kg", "17"); await fill("Set 1 Reps", "15"); await tap("Add drop to set 1"); await tap("Set 1 done"); await see("Enter the reps for each drop");
    await fill("Set 1 drop 1 kg", "15"); await fill("Set 1 drop 1 Reps", "10"); await tap("Add drop to set 1"); await fill("Set 1 drop 2 kg", "10"); await fill("Set 1 drop 2 Reps", "6"); await shot("1-drop");
    await tap("Set 1 done"); await see("1/3 sets"); await see("Rest"); await tap("Skip rest"); await tap("Set 2 done"); await see("2/3 sets"); await tap("Skip rest"); // set 2 repeats the drops
    await tap("Remove drop 2 from set 3"); await tap("Remove drop 1 from set 3"); await tap("Remove last set");
    await tap("Superset Incline Bench Press"); await tap("Choose a new exercise"); await fill("Search exercises", "chest fly"); await tap("Chest Fly"); await see("Next: Chest Fly, set 1");
    await tap("Set 2 done"); await tap("Set 1 done"); await tap("Set 1 done"); await sleep(300); assert.equal(await p.$("section[aria-label='Rest timer']"), null, "no rest inside a round");
    await fill("Set 1 kg", "17"); await p.evaluate(() => { const c = document.querySelector('section[aria-label="Chest Fly"]'); c.querySelector('[aria-label="Set 1 done"]').click(); }); await sleep(300); assert.ok(await p.$("section[aria-label='Rest timer']"), "rest after the round"); await shot("2-pair");
    await p.reload({ waitUntil: "load" }); await see("Superset"); await tap("Set 2 done"); await tap("Finish"); await tap("Save 3 sets"); await see("Workout saved");
    const [id, w] = Object.entries(await stored(`${G}workouts`)).find(([, x]) => x.date === day(0));
    assert.deepEqual(w.exercises[0].sets[1], { weight: 17, reps: 15, drops: [{ weight: 15, reps: 10 }, { weight: 10, reps: 6 }] }); assert.ok(w.exercises[0].superset); assert.equal(w.exercises[0].superset, w.exercises[1].superset);
    await go(`/history/${id}`); await see("Superset with Chest Fly"); await see("17 kg × 15 → 15 kg × 10 → 10 kg × 6"); await sleep(1500); assert.match(await p.evaluate(() => document.querySelector("main").innerText), /\b3\s+Sets/); await shot("3-detail"); await tap("Save as plan"); await go(`/history/${id}`); await tap("Edit"); await see("Editing workout"); assert.equal(await p.$eval('[aria-label="Set 2 drop 2 Reps"]', (e) => e.value), "6"); await tap("Drop changes"); await tap("Drop changes");
    await go("/templates"); await tap("Any day"); await see("Superset"); await tap("Edit plan"); await shot("4-plan"); await tap("Save plan"); await tap("Any day"); await tap("Start workout"); await see("Next: Incline Bench Press, set 1"); assert.equal(await p.$eval('[aria-label="Set 1 drop 1 kg"]', (e) => e.placeholder), "15"); await shot("5-again");
    await tap("Options for Chest Fly"); await tap("Take out of superset"); await unseen("Next: Incline");
  } },
  "warm-ups don't count": { data: seed(), fn: async ({ tap, fill, see, stored, go }) => {
    await go("/add"); await tap("Empty workout"); await tap("Add exercise"); await fill("Search exercises", "leg press"); await tap("Leg Press"); await tap("Warm-up, set 1"); await fill("Set 1 kg", "500"); await fill("Set 1 Reps", "5"); await tap("Set 1 done"); await fill("Set 2 kg", "50"); await fill("Set 2 Reps", "8"); await tap("Set 2 done");
    await tap("Finish"); await tap("Save"); await see("Workout saved"); await see("400");
    const w = Object.values(await stored(`${G}workouts`)).find((x) => x.date === day(0)); assert.equal(w.exercises[0].sets[0].warmup, true);
    await go("/progress?tab=records"); await see("Leg Press"); assert.ok(!(await stored(`${G}workouts`)).none);
  } },
  "food: search, change amount, custom, copy, water": { data: seed(), fn: async ({ tap, fill, see, stored, go }) => {
    await go("/diet"); await tap("Add food to breakfast"); await fill("Search foods", "chapati"); await tap("Roti"); await fill("Amount", "2"); await tap("Add food"); await see("238 kcal");
    await tap("Roti, 238 kcal"); await fill("Amount", "3"); await tap("Save amount"); await see("356 kcal");
    await tap("Copy from the day before"); await tap("500 ml"); await tap("Add food to snacks"); await tap("New food"); await fill("Food name", "Mum's laddoo"); await fill("Serving size", "40"); await fill("Calories", "180"); await fill("Protein", "3"); await tap("Save food"); await tap("Add food"); await see("Mum's laddoo");
    const d = (await stored(`${G}diet`))[day(0)]; assert.equal(d.meals.breakfast.length, 1); assert.equal(d.totals.calories, 356 + 1225 + 180); assert.equal(d.water, 0.5);
    await tap("Remove Roti"); await tap("Previous day"); await see("Yesterday");
  } },
  "own plan with a new exercise": { data: seed(), fn: async ({ tap, fill, see, stored, go }) => {
    await go("/templates"); await tap("New plan"); await tap("Save plan"); await see("Give the plan a name"); await fill("Name", "Garage day"); await tap("Add exercise"); await fill("Search exercises", "sandbag clean"); await tap("Create Sandbag Clean"); await tap("Create exercise"); await fill("Target", "6"); await tap("Save plan"); await see("Garage day");
    await tap("Any day Garage day"); await tap("Start workout"); await see("Target 6 reps"); await tap("Minimise workout"); await see("in progress"); await tap("Resume"); await tap("Discard workout"); await tap("Discard"); await sleep(200); assert.equal(await stored("gymtrack:draft:guest"), null);
  } },
  "body, goals, recovery, units, targets, erase": { data: seed(), fn: async ({ p, tap, fill, see, go }) => {
    await go("/"); await tap('Mark "Bench 100 kg" as done'); await tap("Reached (1)"); await tap('Reopen "Bench 100 kg"'); await tap("Add goal"); await fill("Goal", "10 pull-ups"); await tap("Add goal"); await see("10 pull-ups");
    await go("/progress?tab=body"); await tap("Log weight"); await fill("Weight", "5"); await tap("Save"); await see("Check that weight"); await fill("Weight", "71.4"); await tap("Save"); await see("71.4");
    await go("/settings"); await tap("Pounds"); await tap("Light"); assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), "light"); await tap("Calculate"); await fill("Age", "30"); await fill("Height", "175"); await tap("Use these targets"); await tap("Set by hand"); await fill("Calories", "100"); await see("should be between"); await fill("Calories", "2500"); await tap("Save targets"); await see("2,500");
    await go("/progress?tab=body"); await see("157.4"); await go("/recovery"); await fill("Sleep", "7.5"); await tap("Save check-in"); await see("7.5 h sleep");
    await go("/settings"); await tap("Erase guest data"); await tap("Erase"); await see("Log in"); assert.equal(await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("gymtrack:guest")).length), 0);
  } },
  "backup file restores what was lost": { data: seed(), fn: async ({ p, tap, see, stored, go }) => {
    await go("/settings");
    await p.evaluate(() => { const make = URL.createObjectURL; URL.createObjectURL = (b) => { window.saved = b; return make(b); }; });
    await tap("Export everything"); const text = await p.evaluate(() => window.saved.text()); writeFileSync(`${SHOTS}/backup.json`, text); writeFileSync(`${SHOTS}/bad.json`, "{}");
    const all = Object.keys(JSON.parse(text).workouts).length;
    await go("/history/legacy"); await tap("Delete"); await tap("Delete"); await sleep(200); await go("/settings");
    const input = await p.waitForSelector('input[aria-label="Backup file"]');
    await input.uploadFile(`${SHOTS}/bad.json`); await see("isn't a GymTrack backup"); await input.uploadFile(`${SHOTS}/backup.json`); await tap("Restore"); await see("Restored 1 entry");
    assert.equal(Object.keys(await stored(`${G}workouts`)).length, all);
    await input.uploadFile(`${SHOTS}/backup.json`); await sleep(300); await tap("Restore"); await see("already here");
  } },
  "opens without a connection": { data: seed(), fn: async ({ p, see, go }) => {
    await go("/"); await p.evaluate(() => navigator.serviceWorker.ready); await until(() => p.evaluate(async () => (await caches.keys()).length > 0 && (await (await caches.open((await caches.keys())[0])).keys()).length > 20), "files cached");
    await p.reload({ waitUntil: "load" }); await p.setOfflineMode(true);
    const worker = await p.browser().waitForTarget((t) => t.type() === "service_worker" && t.browserContext() === p.browserContext()); const cdp = await worker.createCDPSession(); await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await go("/progress?tab=records"); await see("Flat Bench Press"); await go("/tools"); await see("Plate calculator");
  }, ignore: /ERR_INTERNET_DISCONNECTED|ERR_FAILED/ },
  "swipe weeks, pull out a plate, pull a sheet shut, big rest timer": { data: seed(), fn: async ({ p, tap, see, unseen, go }) => {
    const pull = async (selector, dx, dy) => {
      const [x, y] = await p.$eval(selector, (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 3, r.y + r.height / 2]; });
      const t = await p.touchscreen.touchStart(x, y); for (const k of [0.3, 0.7, 1]) await t.move(x + dx * k, y + dy * k); await t.end(); await sleep(500);
    };
    await go("/"); await see("This week"); await sleep(900); await pull(".touch-pan-y", 120, 0); await see("Last week"); assert.equal(await p.$('[aria-expanded="true"]'), null, "a swipe must not count as a tap");
    await tap(new Date().toLocaleDateString("en-GB", { weekday: "long" })); await see("Open workout"); await pull(".touch-pan-y", -120, 0); await see("This week"); await unseen("Open workout"); await pull(".touch-pan-y", -120, 0); await see("This week"); await tap("Previous week"); await see("Last week");
    await go("/templates"); await tap("Monday Chest + Triceps A"); await pull("dialog h2", 0, 60); assert.ok(await p.$("dialog[open]"), "a short pull springs back"); await pull("dialog h2", 0, 180); assert.equal(await p.$("dialog[open]"), null);
    await tap("Monday Chest + Triceps A"); await tap("Start workout"); await tap("Set 1 done"); await see("New best"); await tap("Show the rest timer"); await see("Flat Bench Press, set 2"); await tap("15 seconds more"); await p.keyboard.press("Escape"); await sleep(300); assert.equal(await p.$("dialog[open]"), null); await tap("Show the rest timer"); await tap("Skip rest"); await sleep(200); assert.equal(await p.$("dialog[open], section[aria-label='Rest timer']"), null);
  } },
  "keyboard and old links": { data: seed(), width: 1280, height: 860, fn: async ({ p, tap, go }) => {
    await go("/"); await tap("Add goal"); assert.ok(await p.$("dialog[open]")); await p.keyboard.press("Escape"); await sleep(250); assert.equal(await p.$("dialog[open]"), null);
    await go("/pr"); await until(() => p.url().includes("tab=records"), "redirect"); await p.focus('[role="tab"][aria-selected="true"]'); await p.keyboard.press("ArrowRight"); await until(() => p.url().includes("tab=body"), "arrow key moves tab");
  } },
  "three years of data stays quick": { data: seed(1100), fn: async ({ p, see, go }) => {
    const slow = [];
    for (const [path, text] of [["/", "Recent workouts"], ["/history", "logged"], ["/progress", "Sets per muscle group"], ["/progress?tab=records", "Squat"], ["/progress?tab=streaks", "Total lifted"], ["/exercises", "Exercises"], ["/diet", "Last 7 days"]]) {
      const t = Date.now(); await go(path); await see(text); const ms = Date.now() - t; if (ms > 2500) slow.push(`${path} ${ms} ms`);
    }
    assert.deepEqual(slow, []);
    const { JSHeapUsedSize } = await p.metrics(); console.log(`     3 years of data: ${(JSHeapUsedSize / 1e6).toFixed(0)} MB heap`); assert.ok(JSHeapUsedSize < 120e6);
  } },
};

const product = { status: 1, product: { product_name: "Test bar", brands: "Acme", serving_quantity: "60", nutriments: { "energy-kcal_100g": 400, proteins_100g: 30 } } };
const camera = {
  "scan a barcode, then again offline": { data: seed(), fn: async ({ p, tap, see, go }) => {
    let calls = 0; await p.setRequestInterception(true);
    p.on("request", (r) => { if (!r.url().includes("openfoodfacts")) return r.continue(); calls++; assert.ok(r.url().includes("/4006381333931.json")); r.respond({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(product) }); });
    await go("/diet"); await tap("Add food to snacks"); await tap("Barcode"); await see("Acme Test bar"); await see("240"); await see("Open Food Facts"); await tap("Add food"); await see("Acme Test bar added");
    await tap("Add food to dinner"); await tap("Barcode"); await see("Acme Test bar"); assert.equal(calls, 1);
  } },
};

export default async function run() {
  const video = `${process.cwd()}/${SHOTS}/barcode.y4m`; barcodeVideo("4006381333931", video);
  const [plain, cam] = await Promise.all([launch(), launch(["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${video}`])]);
  const ok = await Promise.all([suite("guest", plain, scenarios), suite("camera", cam, camera, 1)]);
  await Promise.all([plain.close(), cam.close()]);
  return ok.every(Boolean);
}
