// Every screen in each theme and size: page errors, sideways overflow, touch size and accessibility (axe).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { APP, launch, open, seed, SHOTS, sleep } from "./helpers.mjs";

const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const PATHS = { home: "/", start: "/add", plans: "/templates", food: "/diet", training: "/progress", records: "/progress?tab=records", body: "/progress?tab=body", streaks: "/progress?tab=streaks", history: "/history", workout: "/history/legacy", exercise: "/exercises/Flat%20Bench%20Press", exercises: "/exercises", recovery: "/recovery", tools: "/tools", settings: "/settings", profile: "/profile", privacy: "/privacy", terms: "/terms", deletion: "/delete-account" };
const VIEWS = { phone: { width: 390 }, small: { width: 320, height: 640 }, compact: { width: 360, height: 740 }, light: { width: 390, theme: "light" }, desktop: { width: 1280, height: 860 } };

const inspect = () => {
  const main = [...document.querySelectorAll("dialog[open]")].pop() || document.body;
  const seen = (e) => e.offsetParent !== null && getComputedStyle(e).visibility !== "hidden" && !e.classList.contains("sr-only");
  return {
    overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
    cut: [...main.querySelectorAll(".set-last")].filter((e) => e.scrollWidth > e.clientWidth).map((e) => `${e.innerText} (${e.clientWidth} of ${e.scrollWidth}px)`),
    // 44 px tall, or a link inside a sentence, which guidelines exempt.
    small: [...main.querySelectorAll("button,a[href],select,input:not(.sr-only):not([type=range]),summary")].filter((e) => seen(e) && e.getBoundingClientRect().height < 43.5 && getComputedStyle(e).display !== "inline").map((e) => `${Math.round(e.getBoundingClientRect().height)}px ${(e.getAttribute("aria-label") || e.innerText || e.type).slice(0, 40)}`),
  };
};
export default async function run() {
  const b = await launch(); const bad = [];
  const check = async (p, name, view) => {
    const r = await p.evaluate(inspect);
    if (r.overflow) bad.push(`${name}: ${r.overflow}px wider than the screen`);
    for (const s of new Set(r.cut)) bad.push(`${name}: "Last time" cut off: ${s}`);
    if (view !== "desktop") for (const s of new Set(r.small)) bad.push(`${name}: small target ${s}`);
    if (view !== "small") {
      await p.evaluate(axe);
      const { violations } = await p.evaluate(() => window.axe.run(document, { resultTypes: ["violations"] }));
      for (const v of violations) bad.push(`${name}: axe ${v.id} (${v.impact}) ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 110)).join(" || ")}`);
    }
    await p.screenshot({ path: `${SHOTS}/${name}.png` });
  };
  await Promise.all(Object.entries(VIEWS).map(async ([view, options]) => {
    const p = await open(b, { ...options, data: seed() });
    for (const [n, path] of Object.entries(PATHS)) { await p.goto(APP + path, { waitUntil: "load" }); await p.waitForSelector("h1"); await sleep(350); await check(p, `${view}-${n}`, view); }
    const click = (t) => p.evaluate((t) => [...document.querySelectorAll("button")].find((e) => (e.getAttribute("aria-label") || e.innerText).includes(t)).click(), t);
    for (const [n, path, ...taps] of [["live", "/templates", "Chest + Triceps A", "Start workout", "Set 1 done"], ["finish", "/add", "Finish"], ["picker", "/add", "Add exercise"], ["addfood", "/diet", "Add food to lunch"], ["editor", "/templates", "New plan"]]) {
      await p.goto(APP + path, { waitUntil: "load" }); await p.waitForSelector("h1"); await sleep(300); for (const t of taps) { await click(t); await sleep(300); } await check(p, `${view}-${n}`, view);
    }
    for (const x of new Set(p.problems)) bad.push(`${view}: ${x}`);
    const q = await open(b, options); await q.goto(APP, { waitUntil: "load" }); await q.waitForSelector("h1"); await check(q, `${view}-login`, view); for (const x of new Set(q.problems)) bad.push(`${view} login: ${x}`);
  }));
  await b.close();
  console.log(bad.length ? `FAIL screens:\n       ${[...new Set(bad)].join("\n       ")}` : "ok   screens: every page, sheet, theme and size");
  return !bad.length;
}
