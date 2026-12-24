# Store listing

Text and answers to paste into Google Play Console and App Store Connect. Screenshots are in `google-play/` and `app-store-6.9/`. Remake them with `npm run store:shots`.

## Google Play

**App name** (30 max)

    GymTrack: Workout Log

**Short description** (80 max)

    Log workouts, follow training plans, track food and see your strength grow.

**Full description** (4000 max)

    GymTrack is a fast workout log with training plans, a food diary and clear progress charts. It works offline, and you can try it without an account.

    LOG WORKOUTS QUICKLY
    • See what you lifted last time next to every set
    • Get a suggested weight when you hit all your reps
    • Rest timer starts when you tick a set
    • Warm-up sets stay out of your records
    • Strength, cardio, carries and timed holds

    FOLLOW A PLAN OR BUILD YOUR OWN
    • Four programs: Push Pull Legs, Full Body, Upper / Lower and No-Equipment Home
    • Over 100 exercises, and you can add your own
    • Copy any plan and change it to suit you

    SEE YOUR PROGRESS
    • Personal records and estimated one-rep max
    • Weekly volume, muscle balance and training streaks
    • Body weight and measurements

    TRACK FOOD AND WATER
    • Calories, protein, carbs, fat and water
    • Scan a barcode to look up packaged food
    • Save your own foods

    YOUR DATA IS YOURS
    • No ads
    • Use it as a guest, or make an account to sync your devices
    • Export your workouts or a full backup at any time
    • Delete your account inside the app

    Kilograms or pounds, dark or light theme.

    GymTrack is a logging tool, not medical advice. Talk to a doctor before starting a new training or eating plan. Packaged food data comes from Open Food Facts and can be wrong, so always check the label.

**Category:** Health & Fitness

**Graphics:** `public/icon-512.png` (icon), `google-play/feature-graphic.png`, `google-play/1` to `6`

## App Store

**Name** (30 max)

    GymTrack: Workout Log

**Subtitle** (30 max)

    Lifting plans, food, progress

**Promotional text** (170 max)

    Log every set in seconds, see what you lifted last time and watch your records climb. Works offline, with or without an account.

**Keywords** (100 max)

    gym,strength,weight,tracker,bodybuilding,exercise,planner,fitness,calorie,protein,macro,reps

**Description:** use the Google Play text.

**Category:** Health & Fitness

**Screenshots:** `app-store-6.9/1` to `6` (1320 x 2868). If the iPad version stays enabled in Xcode, Apple also asks for iPad screenshots.

## Links both stores ask for

These only work once the web version is online.

| Field | Address |
|---|---|
| Privacy policy | `https://YOUR-SITE/privacy` |
| Account deletion (Google Play) | `https://YOUR-SITE/delete-account` |
| Support | Your site or support page, plus the email in `src/config/app.js` |

## Note for the reviewers

    You can review the whole app without an account: tap "Try it without an account" on the first screen. To check account features, sign up with any email address. Account deletion is in Settings > Account > Delete account. The camera is only used to scan food barcodes.

## Privacy form answers

Based on what the code does today. Check them against the form's current wording, because you are responsible for the answers.

| Data | Collected | Linked to the person | Why |
|---|---|---|---|
| Email address | Yes, with an account | Yes | Account, app features |
| User ID | Yes, with an account | Yes | Account, app features |
| Name and photo | Optional | Yes | Profile |
| Fitness: workouts, plans, goals | Yes, with an account | Yes | App features |
| Health: weight, measurements, food, sleep, mood | Optional | Yes | App features |
| Notes the person types | Optional | Yes | App features |

- **Used for tracking or ads:** no
- **Sold:** no
- **Encrypted in transit:** yes
- **People can ask for deletion:** yes, in the app and on the web page
- **Guests:** nothing leaves the device except barcode numbers, sent to Open Food Facts when they look up a product
- **Not used:** location, contacts, microphone, advertising ID, analytics, crash reporting

## Other questions

- **Google Play health apps declaration:** activity and fitness, nutrition and weight management, sleep and mood logging. It is not a medical device.
- **Target age:** 16 and over, to match the privacy policy. Don't choose any children's age group.
- **Ads:** none. **In-app purchases:** none yet.
- **Google Play testing:** new personal developer accounts have to run a closed test before they can publish. See the current rule in Play Console and plan time for it.
