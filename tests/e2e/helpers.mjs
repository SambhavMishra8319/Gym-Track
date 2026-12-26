import { existsSync, mkdirSync } from "node:fs";
import puppeteer from "puppeteer-core";

export const APP = "http://localhost:4198";
export const SHOTS = "node_modules/.cache/e2e-shots";
mkdirSync(SHOTS, { recursive: true });

const CHROME = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
export const launch = (args = []) => {
  if (!CHROME) throw new Error("Chrome not found. Set CHROME_PATH.");
  return puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run", ...args] });
};
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function until(fn, what, ms = 9000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) if (await fn()) return;
  throw new Error(`timed out: ${what}`);
}
export const day = (ago) => {
  const d = new Date();
  d.setDate(d.getDate() - ago);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const LIFTS = [
  ["Chest + Triceps A", [["Flat Bench Press", 60], ["Chest Fly", 30], ["Tricep Pushdown", 25]]],
  ["Back + Biceps A", [["Deadlift", 100], ["Lat Pulldown", 50], ["Barbell Curl", 25]]],
  ["Legs + Shoulders A", [["Squat", 80], ["Leg Press", 120], ["Lateral Raise", 8]]],
];
/** Someone who has trained three times a week for `days`, including entries as version 1 stored them. */
export function seed(days = 80) {
  const s = { workouts: {}, weights: {}, diet: {}, bodyMetrics: {}, mindLogs: {}, goals: {}, customFoods: {}, templates: {} };
  let n = 0;
  for (let ago = days; ago >= 1; ago--) {
    if (![0, 2, 4].includes(ago % 7)) continue;
    const [name, exercises] = LIFTS[n++ % 3];
    const week = Math.floor((days - ago) / 7) % 20;
    s.workouts[`w${ago}`] = {
      name, date: day(ago), createdAt: new Date(Date.now() - ago * 864e5).toISOString(), durationSec: 3000,
      exercises: exercises.map(([e, kg], order) => ({ name: e, order, sets: [8, 8, 8].map((reps) => ({ weight: kg + week * 2.5, reps })) })),
    };
  }
  s.workouts.legacy = {
    date: day(75), createdAt: new Date(Date.now() - 75 * 864e5).toISOString(),
    exercises: [
      { name: "bench press", sets: [{ reps: 10, weight: "body" }, { reps: "", weight: "20/20" }] },
      { name: "Dead Hang", type: "duration", sets: [{ duration: "3 x 45 sec" }] },
      { name: "zercher thing", muscleGroup: "Legs", sets: [{ reps: 5, weight: "40" }] },
    ],
  };
  for (let i = 0; i < Math.min(days, 400); i += 2) s.weights[`b${i}`] = { date: day(i), weight: 74 - Math.max(0, 30 - i) * 0.08 };
  s.bodyMetrics = { a: { date: day(30), waist: "86", chest: "98" }, b: { date: day(2), waist: "84", chest: "99", bodyFat: "17" } };
  for (let i = 0; i < Math.min(days, 700); i++) {
    if (i < 7) s.mindLogs[`m${i}`] = { date: day(i + 1), mood: "Good", stress: "Low", sleep: String(6.5 + (i % 3) * 0.5) };
    s.diet[day(i + 1)] = {
      date: day(i + 1), water: 2,
      meals: {
        breakfast: [{ id: `x${i}`, foodId: "oats-dry", name: "Oats, dry", quantity: 1, servingName: "1 cup", grams: 80, calories: 311, protein: 13.5, carbs: 53, fat: 5.5, fiber: 8 }],
        lunch: [{ id: `y${i}`, foodId: "chicken-biryani", name: "Chicken biryani", quantity: 2, servingName: "1 plate", grams: 700, calories: 1225, protein: 63, carbs: 143, fat: 44, fiber: 7 }],
      },
    };
  }
  s.goals.g1 = { title: "Bench 100 kg", description: "", targetDate: "" };
  s.profile = { me: { displayName: "Asha Rao" } };
  s.settings = { preferences: { onboarded: true, weeklyGoal: 4, program: "split" } };
  return s;
}

/** A fresh browser profile. `data` starts it as a guest who already logged that data. */
export async function open(browser, { data, width = 390, height = 844, theme } = {}) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1.5, isMobile: width < 600, hasTouch: width < 600 });
  page.setDefaultTimeout(20000); // moving guest data into an account takes over 9 s on a busy laptop
  page.setDefaultNavigationTimeout(20000);
  page.problems = [];
  page.on("pageerror", (e) => page.problems.push(`pageerror ${e.message}`));
  page.on("console", (m) => ["error", "warn"].includes(m.type()) && page.problems.push(`${m.type()} ${m.text()}`));
  if (data) {
    if (theme) data.settings.preferences.theme = theme;
    await page.evaluateOnNewDocument((d) => {
      if (localStorage.seeded) return;
      localStorage.seeded = 1;
      localStorage["gymtrack:guest"] = "1";
      for (const k in d) localStorage[`gymtrack:guest:${k}`] = JSON.stringify(d[k]);
    }, data);
  }
  return page;
}

/** Finds things the way a person or screen reader would: by visible text or label, in the front dialog first. */
export const ui = (p) => ({
  p,
  tap: async (text) => {
    const h = await p.waitForFunction((t) => {
      const root = [...document.querySelectorAll("dialog[open]")].pop() || document;
      const name = (e) => (e.getAttribute("aria-label") || e.innerText).replace(/\s+/g, " ").trim();
      const all = [...root.querySelectorAll("button,a,summary,[role=switch]")].filter((e) => e.offsetParent !== null && !e.disabled);
      return all.find((e) => name(e) === t) || all.find((e) => name(e).startsWith(t)) || all.find((e) => name(e).includes(t));
    }, {}, text).catch(() => { throw new Error(`nothing to tap: "${text}"`); });
    await h.evaluate((e) => { e.scrollIntoView({ block: "center" }); e.click(); });
    await sleep(180);
  },
  fill: async (label, value) => {
    const h = await p.waitForFunction((l) => {
      const root = [...document.querySelectorAll("dialog[open]")].pop() || document;
      return [...root.querySelectorAll("input,textarea,select")].find((e) => (e.getAttribute("aria-label") || e.closest("label")?.innerText || "").startsWith(l));
    }, {}, label).catch(() => { throw new Error(`no field: "${label}"`); });
    await h.evaluate((e, v) => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), "value").set.call(e, v);
      for (const type of ["input", "change"]) e.dispatchEvent(new Event(type, { bubbles: true }));
    }, value);
    await sleep(80);
  },
  see: (text) => p.waitForFunction((t) => document.body.innerText.includes(t), {}, text).catch(() => { throw new Error(`never saw: "${text}"`); }),
  unseen: async (text) => { if (await p.evaluate((t) => document.body.innerText.includes(t), text)) throw new Error(`should not show: "${text}"`); },
  stored: (key) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key),
  go: (path) => p.goto(APP + path, { waitUntil: "load" }),
});

/** Runs scenarios at the same time, each in its own profile. A page error fails its scenario. */
export async function suite(title, browser, scenarios, limit = 4) {
  const results = [];
  const queue = Object.entries(scenarios);
  await Promise.all(Array.from({ length: limit }, async () => {
    for (let next; (next = queue.shift()); ) {
      const [name, { fn, ignore, ...options }] = next;
      const page = await open(browser, options);
      try {
        await fn(ui(page));
        const problems = page.problems.filter((x) => !ignore?.test(x));
        if (problems.length) throw new Error(`page reported: ${problems.slice(0, 3).join(" | ")}`);
        results.push([true, name]);
      } catch (e) {
        await page.screenshot({ path: `${SHOTS}/FAIL-${name.replace(/\W+/g, "-")}.png` }).catch(() => {});
        results.push([false, `${name}\n       ${e.message}\n       ${(e.stack || "").split("\n").find((l) => /e2e\/(?!helpers)/.test(l))?.trim() || ""}\n       ${page.problems.slice(0, 3).join("\n       ")}`]);
      }
      await page.browserContext().close().catch(() => {});
    }
  }));
  for (const [ok, text] of results) console.log(`${ok ? "ok  " : "FAIL"} ${title}: ${text}`);
  return results.every(([ok]) => ok);
}
