import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/** Writes sw.js so the web version opens without a connection. The phone apps bundle their files and don't use it. */
const offline = () => ({
  name: "gymtrack-offline",
  apply: "build",
  generateBundle(_, bundle) {
    const files = ["/", ...Object.keys(bundle).filter((f) => /\.(js|css|woff2)$/.test(f) && !/Scanner|vietnamese/.test(f)).map((f) => `/${f}`), ...readdirSync("public").map((f) => `/${f}`)];
    const version = createHash("sha256").update(files.join()).digest("hex").slice(0, 12);
    this.emitFile({
      type: "asset",
      fileName: "sw.js",
      source: `const CACHE = "gymtrack-${version}";
const ANY = { ignoreVary: true }; // hosts add "Vary: Origin", which would hide saved files from module requests
const FILES = ${JSON.stringify(files)};
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith("gymtrack-") && k !== CACHE).map((k) => caches.delete(k))))));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/__/")) return;
  // Pages: newest first, saved copy without signal. Built files never change, so the saved copy is fine.
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match("/", ANY)));
  else e.respondWith(caches.match(e.request, ANY).then((hit) => hit || fetch(e.request)));
});
`,
    });
  },
});

export default defineConfig({
  plugins: [react(), offline()],
  build: {
    // Android WebView 92+ and iOS 15.4+; keep in step with capacitor.config.json.
    target: ["es2021", "chrome92", "safari15.4"],
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: (id) => (/node_modules\/(@firebase|firebase|idb)\//.test(id) ? "firebase" : /node_modules\/(react|react-dom|react-router|react-router-dom|@remix-run|scheduler)\//.test(id) ? "react" : undefined),
      },
    },
  },
});
