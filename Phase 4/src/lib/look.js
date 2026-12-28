// The look of the page around the content: theme, section colour, status bar.
// Each main section wears a competition plate colour. index.css maps data-section to the real values.
import { syncStatusBar } from "../native";

const SECTIONS = { "/templates": "blue", "/diet": "green", "/progress": "red" };
const FLOODS = { "/templates": "#1d62c9", "/diet": "#167a42", "/progress": "#cc2b22", "/add": "#ffc91f", finished: "#0e1116" };
let theme = "dark";
let path = "";

function paint() {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.section = SECTIONS[path] || "yellow";
  root.style.setProperty("--cover", FLOODS[path] || "rgb(var(--bg))"); // behind the clock, see body::before
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", FLOODS[path] || (theme === "light" ? "#f0f2f5" : "#0e1116"));
  // Clock and battery sit on the section colour: dark icons on yellow, light ones on the rest.
  syncStatusBar(path === "/add" ? "light" : FLOODS[path] ? "dark" : theme);
}

export function setTheme(choice) {
  theme = choice === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : choice === "light" ? "light" : "dark";
  paint();
}
/** A path, "finished" for the black stage after a workout, or "" for screens outside the main layout, such as login. */
export function setSection(pathname) {
  path = pathname;
  paint();
}
