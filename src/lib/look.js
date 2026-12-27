// The look of the page around the content: theme, section colour, status bar.
// Beige and black everywhere, with one soft plate colour per main section. The values are in index.css.
import { syncStatusBar } from "../native";

const SECTIONS = { "/templates": "sand", "/diet": "sage", "/progress": "clay", finished: "clay" };
const FLOODED = ["/templates", "/diet", "/progress", "/add"];
const STAGE = "#16130f"; // behind the judges' lights
let theme = "light";
let path = "";

function paint() {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.section = SECTIONS[path] || "main";
  const token = (name) => `rgb(${getComputedStyle(root).getPropertyValue(name).trim().split(" ").join(", ")})`;
  const cover = path === "finished" ? STAGE : token(FLOODED.includes(path) ? "--flood" : "--bg");
  root.style.setProperty("--cover", cover); // behind the clock, see body::before
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", cover);
  // Clock and battery: light icons on a dark cover, dark icons on a light one.
  const [r, g, b] = cover === STAGE ? [22, 19, 15] : cover.match(/\d+/g).map(Number);
  syncStatusBar(r * 0.3 + g * 0.59 + b * 0.11 < 128 ? "dark" : "light");
}

export function setTheme(choice) {
  theme = choice === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : choice === "dark" ? "dark" : "light";
  paint();
}
/** A path, "finished" for the black stage after a workout, or "" for screens outside the main layout, such as login. */
export function setSection(pathname) {
  path = pathname;
  paint();
}
