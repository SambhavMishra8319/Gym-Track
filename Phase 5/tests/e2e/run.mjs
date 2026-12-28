// npm run test:e2e. Builds against the local Firebase emulator, serves it and drives it in Chrome.
// Name suites to run only those: npm run test:e2e -- guest cloud screens
import { build, preview } from "vite";

const EMULATOR = "demo-gymtrack"; // "demo-" projects can't reach real Firebase
if (!(await fetch("http://127.0.0.1:8088").then(() => true, () => false))) {
  console.error("The Firebase emulator isn't running. In another terminal: npm run emulator");
  process.exit(1);
}
Object.assign(process.env, { VITE_USE_EMULATOR: "1", VITE_FIREBASE_PROJECT_ID: EMULATOR, VITE_FIREBASE_API_KEY: "demo", VITE_FIREBASE_AUTH_DOMAIN: "localhost" });
const outDir = "node_modules/.cache/e2e-dist";
await build({ logLevel: "error", build: { outDir, emptyOutDir: true } });
const server = await preview({ logLevel: "error", build: { outDir }, preview: { port: 4198, strictPort: true } });
const names = process.argv.slice(2).length ? process.argv.slice(2) : ["guest", "cloud", "screens"];
const ok = []; // one suite at a time: each already runs several pages, and a starved browser gives false failures
for (const n of names) ok.push(await (await import(`./${n}.mjs`)).default());
server.httpServer.close();
console.log(ok.every(Boolean) ? "\nAll browser tests passed." : "\nSome browser tests failed. Screenshots: node_modules/.cache/e2e-shots");
process.exit(ok.every(Boolean) ? 0 : 1);
