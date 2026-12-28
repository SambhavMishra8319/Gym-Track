// npm run check:release: what still blocks a store upload. Exits 1 until everything passes.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { APP } from "../src/config/app.js";

const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
const gradle = read("android/app/build.gradle");
const ios = read("ios/App/App.xcodeproj/project.pbxproj");
const env = read(".env");
const bundle = existsSync("dist/assets") ? readdirSync("dist/assets").filter((f) => f.endsWith(".js")).map((f) => read(`dist/assets/${f}`)).join("") : "";
const appId = JSON.parse(read("capacitor.config.json")).appId;
const synced = existsSync("android/app/src/main/assets/public/index.html") && read("android/app/src/main/assets/public/index.html") === read("dist/index.html");

const checks = [
  ["Support email is a real mailbox (src/config/app.js)", !/example\.(com|org)$/.test(APP.supportEmail)],
  ["Version matches in package.json, app.js and build.gradle", JSON.parse(read("package.json")).version === APP.version && gradle.includes(`versionName "${APP.version}"`)],
  ["iOS version and bundle ID match", ios.includes(`MARKETING_VERSION = ${APP.version};`) && ios.includes(`PRODUCT_BUNDLE_IDENTIFIER = ${appId};`)],
  ["Firebase keys are filled in (.env)", /VITE_FIREBASE_API_KEY=\S+/.test(env) && /VITE_FIREBASE_PROJECT_ID=\S+/.test(env)],
  ["Test emulator is switched off", !/VITE_USE_EMULATOR=1/.test(env)],
  ["Android application ID matches Capacitor", gradle.includes(`applicationId "${appId}"`)],
  ["Production build exists (npm run build)", Boolean(bundle)],
  ["No private keys in the build", Boolean(bundle) && !/-----BEGIN [A-Z ]*PRIVATE KEY|"private_key"/.test(bundle)],
  ["Android project has the latest build (npm run android:sync)", synced],
  ["Release keystore is set up (android/keystore.properties)", existsSync("android/keystore.properties")],
];
for (const [name, ok] of checks) console.log(`${ok ? "ok  " : "TODO"} ${name}`);
const open = checks.filter(([, ok]) => !ok).length;
console.log(open ? `\n${open} left before you can upload.` : "\nReady to build a signed bundle.");
process.exitCode = open ? 1 : 0;
