// npm run icons. Draws every app icon and launch image from the one mark below, at the sizes already in the project.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { launch } from "../tests/e2e/helpers.mjs";

const [COAL, CREAM, CLAY, BEIGE] = ["#16130f", "#f7f2e8", "#dda98c", "#ece4d6"];
const mark = `<rect x="120" y="128" width="240" height="52" rx="13" fill="${CREAM}"/><rect x="214" y="128" width="52" height="222" rx="13" fill="${CREAM}"/>
  <circle cx="384" cy="384" r="94" fill="${CLAY}"/><path d="M348 384 L374 410 L424 354" fill="none" stroke="${COAL}" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>`;
const centred = `<g transform="translate(256 256) scale(0.88) translate(-299 -299)">${mark}</g>`; // clear of round masks
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${body}</svg>`;
const ART = {
  tile: svg(`<rect width="512" height="512" rx="114" fill="${COAL}"/>${centred}`),
  square: svg(`<rect width="512" height="512" fill="${COAL}"/>${centred}`),
  round: svg(`<circle cx="256" cy="256" r="256" fill="${COAL}"/>${centred}`),
  front: svg(centred),
  back: svg(`<rect width="512" height="512" fill="${COAL}"/>`),
};

const RES = "android/app/src/main/res";
const jobs = [["public/icon-512.png", "square"], ["icon-512.png", "square"], ["assets/icon-only.png", "square"], ["assets/icon-foreground.png", "front"], ["assets/icon-background.png", "back"], ["assets/splash.png", "splash"], ["assets/splash-dark.png", "splash"]];
for (const dir of readdirSync(RES)) {
  if (dir.startsWith("mipmap-") && !dir.includes("anydpi")) for (const [file, art] of [["ic_launcher", "tile"], ["ic_launcher_round", "round"], ["ic_launcher_foreground", "front"], ["ic_launcher_background", "back"]]) jobs.push([`${RES}/${dir}/${file}.png`, art]);
  if (existsSync(`${RES}/${dir}/splash.png`)) jobs.push([`${RES}/${dir}/splash.png`, "splash"]);
}
const IOS = "ios/App/App/Assets.xcassets";
jobs.push([`${IOS}/AppIcon.appiconset/AppIcon-512@2x.png`, "square"]);
for (const f of readdirSync(`${IOS}/Splash.imageset`)) if (f.endsWith(".png")) jobs.push([`${IOS}/Splash.imageset/${f}`, "splash"]);

const browser = await launch();
const page = await browser.newPage();
async function draw(w, h, art) {
  await page.setViewport({ width: w, height: h });
  const size = art === "splash" ? Math.round(Math.max(w, h) * 0.15) : Math.max(w, h);
  await page.setContent(`<style>*{margin:0}body{width:${w}px;height:${h}px;display:grid;place-items:center;overflow:hidden;${art === "splash" ? `background:${BEIGE}` : ""}}svg{width:${size}px;height:${size}px}</style>${ART[art === "splash" ? "tile" : art]}`);
  return Buffer.from(await page.screenshot({ omitBackground: ["tile", "round", "front"].includes(art) }));
}
for (const [file, art] of jobs) {
  const old = readFileSync(file);
  writeFileSync(file, await draw(old.readUInt32BE(16), old.readUInt32BE(20), art)); // PNG header: width, height
}
for (const f of ["public/icon-mark.svg", "icon-mark.svg"]) writeFileSync(f, `${ART.tile}\n`);
// An .ico may simply wrap a PNG.
const png = await draw(48, 48, "tile");
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = 48; head[7] = 48; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
for (const f of ["public/favicon.ico", "favicon.ico"]) writeFileSync(f, Buffer.concat([head, png]));
await browser.close();
console.log(`${jobs.length + 4} files drawn`);
