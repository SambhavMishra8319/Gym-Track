# GymTrack

Workout log, training plans, food diary and progress charts. React + Vite, Firebase, and Capacitor for the phone apps. Works offline, with or without an account.

## Run it

Needs Node 22.12 or newer.

```bash
npm install
cp .env.example .env   # then fill in your Firebase web keys
npm run dev            # http://localhost:5173
npm run build          # production build in dist/
```

## Test it

```bash
npm test                 # calculations, backup and restore (seconds)
npm run emulator         # local Firebase; needs Java. Leave it running in its own terminal
npm run test:e2e         # drives the app in Chrome: guest, accounts, security rules, every screen (~2.5 min)
npm run test:e2e -- cloud    # or just one: guest, cloud, screens
npm run check:release    # what still blocks a store upload
npm audit
```

The browser tests only talk to the local emulator, never to your live project. Failures leave screenshots in `node_modules/.cache/e2e-shots`.

## Where things are

| Path | What |
|---|---|
| `src/config/app.js` | App name, version, support email. **Change these first.** |
| `src/store/` | Data. `backends.js` has the cloud and guest versions; `SessionProvider` is the live workout |
| `src/lib/` | Pure logic (records, streaks, plates, dates, backups), covered by `tests/` |
| `src/lib/motion.js` | Movement: number run-ups, dragging, liquid that levels with the phone. Still for people who turn animations off |
| `src/lib/look.js` | Section colours: beige and black, plus sand for Plans, sage for Food and clay for Progress. The values are in `src/index.css` |
| `src/data/` | Exercises, plans and the food list |
| `src/native.js` | Notifications, haptics, sharing, back button |
| `firestore.rules` | Database security. Must be deployed, see below |
| `docs/` | Audit report and the list of legacy files |
| `store/` | Store listing text, privacy form answers and screenshots (`npm run store:shots` remakes them) |
| `assets/` | Source images for app icons and splash screens. `npm run icons` redraws them all |

Weights are stored in kilograms whatever the display unit. Dates are local `YYYY-MM-DD` strings.

## Before you publish

1. **Deploy the security rules.** Compare them with what is in the Firebase console now, then: `npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT`
2. **Set a real support email** in `src/config/app.js`. It is shown in Settings and the legal pages.
3. **Put the web version online.** Both stores ask for a privacy policy link and Google Play for an account deletion link. They are at `/privacy` and `/delete-account`. `firebase.json` has the hosting settings: `npx firebase-tools deploy --only hosting --project YOUR_PROJECT`
4. **In the Firebase and Google Cloud consoles:** restrict the API key to your domain and app IDs, turn on App Check, set a budget alert, and turn on scheduled Firestore backups.
5. **Have the privacy policy and terms reviewed.** They describe what the code does, but they are a draft, not legal advice.
6. **Check the name.** Search both stores and trademark registers for "GymTrack". The app ID can never change after the first upload.
7. **Fill in the store data forms** to match the privacy policy: email, name, photo, health and fitness data, all linked to the person, none used for tracking.

## Android

Install once:

1. [Android Studio](https://developer.android.com/studio). Its setup wizard installs the SDK and accepts the licences.
2. In Android Studio, More Actions > SDK Manager: **SDK Platform 36**, and under SDK Tools **Build-Tools 36**, **Platform-Tools** and **Command-line Tools**.
3. **JDK 21**, installed separately: `winget install EclipseAdoptium.Temurin.21.JDK`. The project's Gradle 8.14 can't run on Java 25 or newer, and recent Android Studio versions come with Java 25. In Android Studio choose JDK 21 under Settings > Build, Execution, Deployment > Build Tools > Gradle. For the command line (PowerShell):

```powershell
setx ANDROID_HOME "$env:LOCALAPPDATA\Android\Sdk"
setx JAVA_HOME (Get-Item "C:\Program Files\Eclipse Adoptium\jdk-21*").FullName
```

On this PC everything is on D: instead: SDK `D:\Drivers\Android\Sdk`, JDK `D:\Drivers\JDK21`, Gradle cache `D:\Drivers\gradle`, virtual devices `D:\Drivers\Android\avd`, and the variables are already set. Don't run the two `setx` lines here.

To try it without a phone, start the `GymTrack_API37` virtual device:

```powershell
D:\Drivers\Android\Sdk\emulator\emulator.exe -avd GymTrack_API37 -gpu host
```

The last device test, its bugs and its scripts are in `..\device-test\README.md`.

Then, in a new terminal:

```powershell
npm run android:sync                      # build the web app and copy it in
cd android
.\gradlew assembleDebug                   # app\build\outputs\apk\debug\app-debug.apk, to try on a phone
.\gradlew bundleRelease                   # app\build\outputs\bundle\release\app-release.aab, for Play
```

To sign releases, create a key once and **back it up somewhere safe**:

```powershell
keytool -genkeypair -v -keystore gymtrack.jks -alias gymtrack -keyalg RSA -keysize 2048 -validity 10000
```

and describe it in `android/keystore.properties` (git ignores both files):

```
storeFile=gymtrack.jks
storePassword=...
keyAlias=gymtrack
keyPassword=...
```

Raise `versionCode` in `android/app/build.gradle` for every upload.

## iPhone

Needs a Mac with Xcode and an Apple Developer account. The `ios/` project is already set up.

```bash
npm install && npm run build && npx cap sync ios && npx cap open ios
```

In Xcode choose your team under Signing & Capabilities, run it on a phone, then Product > Archive.

## Try on a real phone before release

Rest alert with the screen locked, reminders, barcode scanning, the keyboard over each form, back button, export and restore, airplane mode, and light and dark status bars.

## Food data

`src/data/foodLibrary.js` holds typical values for generic foods. Packaged products come from [Open Food Facts](https://world.openfoodfacts.org) by barcode (Open Database License, credited in the app).

The old JSON files in `src/data/foods` were removed because their branded entries had made-up nutrition values. They are still in git history and the backups; don't bring them back into a published app.
