# Legacy files and unused packages

The 87 files below were deleted on 24 December 2026. The packages and the files outside `src` are still here. Each file was found by following every import from `src/main.jsx`: none of these is reachable, so none is in the shipped app. Together they are 20.2 MB.

To get one back: `git checkout 752d60e -- path/to/file`. The exception is `src/.idea/workspace.xml` (editor settings), which git ignored; it is in `../Phase 2 - backup before production phase`.

## Deleted files (87)

| File | Size | Reason |
|---|---|---|
| `src/.idea/.gitignore` | 0 KB | Replaced in the rebuild; nothing imports it |
| `src/.idea/caches/deviceStreaming.xml` | 89 KB | Replaced in the rebuild; nothing imports it |
| `src/.idea/misc.xml` | 0 KB | Replaced in the rebuild; nothing imports it |
| `src/.idea/modules.xml` | 0 KB | Replaced in the rebuild; nothing imports it |
| `src/.idea/src.iml` | 0 KB | Replaced in the rebuild; nothing imports it |
| `src/.idea/vcs.xml` | 0 KB | Replaced in the rebuild; nothing imports it |
| `src/.idea/workspace.xml` | 6 KB | Replaced in the rebuild; nothing imports it |
| `src/components/AddExercise.jsx` | 2 KB | Replaced in the rebuild; nothing imports it |
| `src/components/Analytics.jsx` | 32 KB | Replaced in the rebuild; nothing imports it |
| `src/components/ExerciseCard.jsx` | 1 KB | Replaced in the rebuild; nothing imports it |
| `src/components/ExerciseHistory.jsx` | 1 KB | Replaced in the rebuild; nothing imports it |
| `src/components/Footer.jsx` | 11 KB | Replaced in the rebuild; nothing imports it |
| `src/components/GoalModal.jsx` | 2 KB | Replaced in the rebuild; nothing imports it |
| `src/components/GoalSettingsModal.jsx` | 2 KB | Replaced in the rebuild; nothing imports it |
| `src/components/GoalsSection.jsx` | 1 KB | Replaced in the rebuild; nothing imports it |
| `src/components/History.jsx` | 4 KB | Replaced in the rebuild; nothing imports it |
| `src/components/Logger.jsx` | 4 KB | Replaced by AddWorkout |
| `src/components/Navbar.jsx` | 7 KB | Replaced by MainLayout |
| `src/components/PRCharts.jsx` | 3 KB | Crashes (chartData undefined); replaced by Records |
| `src/components/ProgressChart.jsx` | 0 KB | Replaced in the rebuild; nothing imports it |
| `src/components/ProtectedRoute.jsx` | 0 KB | Replaced in the rebuild; nothing imports it |
| `src/components/PublicRoute.jsx` | 0 KB | Replaced in the rebuild; nothing imports it |
| `src/components/Stats.jsx` | 1 KB | Replaced in the rebuild; nothing imports it |
| `src/components/diet/DietHistory.jsx` | 1 KB | Replaced by DietTracker and AddFood |
| `src/components/diet/FoodSearch.jsx` | 4 KB | Replaced by DietTracker and AddFood |
| `src/components/diet/MealSection.jsx` | 2 KB | Replaced by DietTracker and AddFood |
| `src/components/diet/NutritionSummary.jsx` | 2 KB | Replaced by DietTracker and AddFood |
| `src/components/diet/WaterTracker.jsx` | 1 KB | Replaced by DietTracker and AddFood |
| `src/data/defaultTemplates.js` | 2 KB | Replaced by data/workoutPlans.js |
| `src/data/foodDatabase.js` | 1 KB | Loads the invented food values |
| `src/data/foodSchema.js` | 1 KB | Shape for the old food data |
| `src/data/foods/beverage.json` | 135 KB | Generated food data with invented values under real brand names |
| `src/data/foods/dairy.json` | 142 KB | Generated food data with invented values under real brand names |
| `src/data/foods/drinks.json` | 0 KB | Generated food data with invented values under real brand names |
| `src/data/foods/fat.json` | 62 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_01.json` | 552 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_02.json` | 542 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_03.json` | 555 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_04.json` | 559 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_05.json` | 561 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_06.json` | 574 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_07.json` | 625 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_08.json` | 622 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_09.json` | 626 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_10.json` | 624 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_11.json` | 624 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_12.json` | 618 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_13.json` | 614 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_14.json` | 620 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_15.json` | 621 KB | Generated food data with invented values under real brand names |
| `src/data/foods/foods_16.json` | 541 KB | Generated food data with invented values under real brand names |
| `src/data/foods/fruits.json` | 615 KB | Generated food data with invented values under real brand names |
| `src/data/foods/grains.json` | 203 KB | Generated food data with invented values under real brand names |
| `src/data/foods/indian-bread.json` | 110 KB | Generated food data with invented values under real brand names |
| `src/data/foods/indian-breakfast.json` | 135 KB | Generated food data with invented values under real brand names |
| `src/data/foods/indian-meal.json` | 306 KB | Generated food data with invented values under real brand names |
| `src/data/foods/indian.json` | 1 KB | Generated food data with invented values under real brand names |
| `src/data/foods/indianCommonFoods.js` | 7 KB | Generated food data with invented values under real brand names |
| `src/data/foods/nuts.json` | 195 KB | Generated food data with invented values under real brand names |
| `src/data/foods/packaged-food.json` | 271 KB | Generated food data with invented values under real brand names |
| `src/data/foods/prepared-meal.json` | 6575 KB | Generated food data with invented values under real brand names |
| `src/data/foods/protein.json` | 366 KB | Generated food data with invented values under real brand names |
| `src/data/foods/recipes.json` | 1 KB | Generated food data with invented values under real brand names |
| `src/data/foods/snacks.json` | 54 KB | Generated food data with invented values under real brand names |
| `src/data/foods/south-indian.json` | 168 KB | Generated food data with invented values under real brand names |
| `src/data/foods/street-food.json` | 116 KB | Generated food data with invented values under real brand names |
| `src/data/foods/supplements.json` | 61 KB | Generated food data with invented values under real brand names |
| `src/data/foods/vegetables.json` | 543 KB | Generated food data with invented values under real brand names |
| `src/data/routinePlans.js` | 2 KB | Replaced by data/workoutPlans.js |
| `src/firebase/auth.js` | 0 KB | Old database access; replaced by src/store |
| `src/firebase/exercises.js` | 4 KB | Old database access; replaced by src/store |
| `src/firebase/goals.js` | 1 KB | Old database access; replaced by src/store |
| `src/firebase/service.js` | 1 KB | Old database access; replaced by src/store |
| `src/firebase/templates.js` | 1 KB | Old database access; replaced by src/store |
| `src/firebase/users.js` | 3 KB | Old database access; replaced by src/store |
| `src/firebase/weightTracking.js` | 2 KB | Old database access; replaced by src/store |
| `src/firebase/wellness.js` | 1 KB | Old database access; replaced by src/store |
| `src/pages/Auth.css` | 1 KB | Old login styles |
| `src/pages/BodyTracker.jsx` | 4 KB | Replaced by Progress > Body |
| `src/pages/Dashboard.jsx` | 1 KB | Replaced by Home |
| `src/pages/RoutinePlanner.jsx` | 3 KB | Replaced by Plans |
| `src/pages/WeightTracking.jsx` | 9 KB | Replaced by Progress > Body |
| `src/services/workoutService.js` | 2 KB | Broken import, never worked |
| `src/styles.css` | 0 KB | Old stylesheet; replaced by index.css |
| `src/styles/custom.css` | 0 KB | Old stylesheet |
| `src/utils/exerciseTypes.js` | 0 KB | Now in exerciseDatabase.js |
| `src/utils/formatDate.js` | 0 KB | Now in lib/dates.js |

Also unused, outside `src`: `food-db-stats.json`, `scripts/build-food-index.mjs`, `scripts/import-openfoodfacts.mjs` and `scripts/import-usda-foods.mjs` (they build the old food data), and the root copies of `favicon.ico`, `icon-512.png` and `icon-mark.svg` (the app uses the ones in `public/`). Keep `logo-full.svg` and `logo-full-dark.png` for store graphics.

## Packages that can go now

`chart.js`, `react-chartjs-2`, `recharts`, `date-fns`, `react-icons`, `framer-motion`: only legacy files import them, if anything does. They are not in the shipped JavaScript.

`@capacitor/browser`: nothing imports it, but it is compiled into the phone apps.

    npm uninstall chart.js react-chartjs-2 recharts date-fns react-icons framer-motion @capacitor/browser
    npx cap sync

After removing them, run `npm test`, `npm run build` and `npm run test:e2e`.
