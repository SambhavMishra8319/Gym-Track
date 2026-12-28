// npm run store:shots. Makes the store screenshots and feature graphic in store/ from the real app,
// as a guest with sample data. Nothing touches Firebase.
import { mkdirSync, readFileSync } from "node:fs";
import { build, preview } from "vite";
import { day, launch, open, seed, sleep, ui } from "../tests/e2e/helpers.mjs";

const URL = "http://localhost:4198"; // the port the test helpers use
const SIZES = {
  "google-play": { w: 1080, h: 1920, shot: 830, view: 700 },
  "app-store-6.9": { w: 1320, h: 2868, shot: 1090, view: 800 },
};
const SHOTS = [
  ["1-workout", "Log every set in seconds", async (u) => { await u.go("/templates"); await u.tap("Chest + Triceps A"); await u.tap("Start workout"); await u.tap("Set 1 done"); }],
  ["2-progress", "See your training add up", (u) => u.go("/progress")],
  ["3-records", "Know your personal records", (u) => u.go("/progress?tab=records")],
  ["4-plans", "Follow a plan or build your own", (u) => u.go("/templates")],
  ["5-food", "Track food, protein and water", (u) => u.go("/diet")],
  ["6-home", "Your week at a glance", (u) => u.go("/")],
];

function sample() {
  const s = seed(80);
  delete s.workouts.legacy;
  const lunch = Object.values(s.diet)[0].meals.lunch[0];
  const oats = Object.values(s.diet)[0].meals.breakfast[0];
  s.diet[day(0)] = { date: day(0), water: 1.75, meals: { breakfast: [oats], lunch: [{ ...lunch, quantity: 1, grams: 350, calories: 613, protein: 31.5, carbs: 71.5, fat: 22, fiber: 3.5 }] } };
  return s;
}

Object.assign(process.env, { VITE_FIREBASE_API_KEY: "", VITE_FIREBASE_PROJECT_ID: "" });
const outDir = "node_modules/.cache/store-dist";
await build({ logLevel: "error", build: { outDir, emptyOutDir: true } });
const server = await preview({ logLevel: "error", build: { outDir }, preview: { port: 4198, strictPort: true } });
const browser = await launch();
const png = (f) => `data:image/png;base64,${readFileSync(f).toString("base64")}`;

// Drawn on the app's own page so the app's font is available.
async function draw(w, h, html, path) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h });
  await page.goto(`${URL}/privacy`, { waitUntil: "load" });
  await page.evaluate(async (body) => {
    document.body.innerHTML = body;
    await Promise.all([...document.images].map((i) => i.decode()));
    await document.fonts.ready;
  }, `<style>*{box-sizing:border-box;margin:0}body{background:#ece4d6;color:#16130f;overflow:hidden;font-family:"Archivo Variable"}</style>${html}`);
  await sleep(200);
  await page.screenshot({ path });
  await page.close();
}

try {
  for (const [store, { w, h, shot, view }] of Object.entries(SIZES)) {
    mkdirSync(`store/${store}`, { recursive: true });
    for (const [name, title, go] of SHOTS) {
      const page = await open(browser, { data: sample(), height: view });
      await page.setViewport({ width: 390, height: view, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
      await go(ui(page));
      await page.waitForSelector("h1");
      await sleep(2600); // past the new-best banner
      const raw = `data:image/png;base64,${await page.screenshot({ encoding: "base64" })}`;
      if (page.problems.length) throw new Error(`${name}: ${page.problems[0]}`);
      await page.browserContext().close();
      const size = Math.round(w * 0.078);
      await draw(w, h, `<div style="height:${h}px;display:flex;flex-direction:column;align-items:center">
        <div style="flex:1;display:flex;align-items:center;padding:0 ${w * 0.08}px;text-align:center;font-size:${size}px;line-height:1.08;font-weight:800;font-stretch:112%;text-wrap:balance">${title}</div>
        <img src="${raw}" style="width:${shot}px;border-radius:44px;border:3px solid #16130f;margin-bottom:${Math.round(h * 0.035)}px"></div>`, `store/${store}/${name}.png`);
      console.log(`store/${store}/${name}.png`);
    }
  }
  await draw(1024, 500, `<div style="height:500px;display:flex;align-items:center;gap:52px;padding:0 84px">
    <img src="${png("public/icon-512.png")}" style="width:250px;height:250px;border-radius:56px">
    <div><div style="font-size:88px;line-height:1;font-weight:850;font-stretch:115%">GymTrack</div>
    <div style="margin-top:20px;font-size:34px;font-weight:550;color:#7a461a">Log it. Lift more next time.</div></div></div>`, "store/google-play/feature-graphic.png");
} finally {
  await browser.close();
  server.httpServer.close();
}
process.exit(0);
