// [name, muscle group, equipment, type, coaching cue, aliases separated by "|"]
// Aliases merge spelling variants into one exercise, so renaming or removing one splits people's history.
const rows = [
  ["Flat Bench Press","Chest","Barbell","strength","Shoulder blades pinned back and down. Lower to mid-chest, drive the bar up and slightly back.","flat bench|falt bench press|bench press"],
  ["Incline Bench Press","Chest","Barbell","strength","Bench at about 30°. Lower to the upper chest with elbows under the bar.","incline bench|incline dumbbell press|incline dumbell press|incline db press"],
  ["Decline Bench Press","Chest","Barbell","strength","Lower to the bottom of the chest. Lock your legs in before unracking.","decline bench|decline dumbbell press|decline db press"],
  ["Flat Dumbbell Press","Chest","Dumbbell","strength","Lower until you feel a stretch, then press up and slightly together.","falt dumbbell press|flat db press"],
  ["Chest Fly","Chest","Machine","strength","Keep a soft, fixed bend in the elbows and hug the weight together.","butterfly|pec deck"],
  ["Cable Fly","Chest","Cable","strength","Step forward for tension at the start. Finish with hands together and squeeze.","cable crossover"],
  ["Push Ups","Chest","Bodyweight","strength","One straight line from head to heels. Elbows about 45° from the body.","pushups|push up|pushup"],
  ["Dips","Chest","Bodyweight","strength","Lean forward for chest, stay upright for triceps. Stop when shoulders reach elbow height.","dip|chest dips|parallel bar dips"],
  ["Machine Chest Press","Chest","Machine","strength","Set the seat so the handles line up with mid-chest.","chest press machine|chest press"],
  ["Dumbbell Pullover","Chest","Dumbbell","strength","Lower behind the head with a slight elbow bend until you feel the lats stretch.","pullover"],
  ["Deadlift","Back","Barbell","strength","Bar over mid-foot, back flat, push the floor away. The bar never leaves your legs.","dead lift"],
  ["Lat Pulldown","Back","Cable","strength","Pull elbows down to your sides and bring the bar to the upper chest.","lat pull down"],
  ["Wide Grip Lat Pulldown","Back","Cable","strength","Hands well outside the shoulders. Lead with the elbows, no swinging.","wide grip pulldown"],
  ["Close Grip Lat Pulldown","Back","Cable","strength","Chest tall, pull the handle to the top of the chest.","close grip|close grip pulldown"],
  ["Seated Row","Back","Cable","strength","Sit tall, pull to the stomach, and let the shoulder blades move.","one rod pull|one arm row|cable row"],
  ["Barbell Row","Back","Barbell","strength","Hinge to about 45° and pull to the lower ribs without jerking.","bent over row"],
  ["T-Bar Row","Back","Barbell","strength","Chest up, pull to the sternum, control the way down.","t bar row|tbar row"],
  ["One Arm Dumbbell Row","Back","Dumbbell","strength","Pull the elbow towards your hip and keep your hips level.","single arm row|single arm dumbbell row|dumbbell row"],
  ["Pull Ups","Back","Bodyweight","strength","Start from a full hang. Drive elbows down until the chin clears the bar.","pullups|pull up|pullup"],
  ["Chin Ups","Back","Bodyweight","strength","Palms facing you. Full hang to chin over the bar.","chinups|chin up|chinup"],
  ["Assisted Pull Up","Back","Machine","strength","Use just enough help to get clean reps, and reduce it over time.","assisted pull ups"],
  ["Straight Arm Pulldown","Back","Cable","strength","Arms nearly straight, sweep the bar to your thighs.",""],
  ["Back Extension","Back","Bodyweight","strength","Hinge at the hips and stop when the body is straight, not arched.","hyperextension|hyperextensions"],
  ["Rack Pull","Back","Barbell","strength","Bar just below the knee. Finish by squeezing the glutes.","rack pulls"],
  ["Shoulder Press","Shoulders","Barbell","strength","Brace, press straight up and move your head through at the top.","military press|overhead press"],
  ["Dumbbell Shoulder Press","Shoulders","Dumbbell","strength","Forearms vertical at the bottom. Press up without arching the back.","db shoulder press|seated dumbbell press"],
  ["Arnold Press","Shoulders","Dumbbell","strength","Start with palms facing you and rotate as you press.",""],
  ["Lateral Raise","Shoulders","Dumbbell","strength","Lead with the elbows to shoulder height. Light and strict beats heavy and swinging.","side delt|side deldroid|side deltoid|side raise|side lateral raise|lateral raises|side lateral raises"],
  ["Front Raise","Shoulders","Dumbbell","strength","Raise to eye level without leaning back.","front delt|front delt raise|front deldroid|front deltoid"],
  ["Rear Delt Fly","Shoulders","Dumbbell","strength","Hinge forward and open the arms wide, thumbs slightly down.","back delt|back delt raise|back deltroid|rear delt|reverse fly|reverse pec deck"],
  ["Face Pull","Shoulders","Cable","strength","Pull the rope to your forehead with elbows high and hands apart.","face pulls"],
  ["Upright Row","Shoulders","Barbell","strength","Use a wide grip and stop when elbows reach shoulder height.","uptight rows|upright rows"],
  ["Shrugs","Shoulders","Dumbbell","strength","Straight up, brief hold, slow down. No rolling.","shoulder shrugs"],
  ["Machine Shoulder Press","Shoulders","Machine","strength","Handles start level with the ears. Keep your back on the pad.",""],
  ["Barbell Curl","Biceps","Barbell","strength","Elbows stay by your sides. If you have to swing, go lighter.","bicep rod curl|indian barbell|indian barbell curl"],
  ["EZ Bar Curl","Biceps","Barbell","strength","Angled grip is kinder to wrists. Full stretch at the bottom.","ez curl|ez bar curls"],
  ["Dumbbell Curl","Biceps","Dumbbell","strength","Turn the palm up as you curl and lower slowly.","db curl|bicep curl|biceps curl|bicep curls"],
  ["Incline Dumbbell Curl","Biceps","Dumbbell","strength","Let the arms hang behind your body for a deep stretch.","incline db curl"],
  ["Hammer Curl","Biceps","Dumbbell","strength","Thumbs up the whole way.","hammer curls"],
  ["Preacher Curl","Biceps","Barbell","strength","Armpits on the pad. Do not bounce at the bottom.","preacher curls"],
  ["Cable Curl","Biceps","Cable","strength","Step back for constant tension and keep elbows still.",""],
  ["Concentration Curl","Biceps","Dumbbell","strength","Brace the elbow against your thigh and squeeze at the top.",""],
  ["Tricep Pushdown","Triceps","Cable","strength","Elbows locked to your sides, straighten fully.","triceps pushdown|triceps extension|tricep extension|cable pushdown"],
  ["Rope Pushdown","Triceps","Cable","strength","Spread the rope apart at the bottom.","rope tricep pushdown|tricep rope pushdown"],
  ["Reverse Grip Tricep Pushdown","Triceps","Cable","strength","Palms up, light weight, full lockout.","reverse grip pushdown"],
  ["Overhead Tricep Extension","Triceps","Dumbbell","strength","Elbows point up and stay in. Lower behind the head.","overhead extension|overhead triceps extension"],
  ["Skull Crushers","Triceps","Barbell","strength","Lower towards the forehead with upper arms still.","skull crusher|lying tricep extension"],
  ["Close Grip Bench Press","Triceps","Barbell","strength","Hands shoulder-width, elbows tucked.","close grip bench"],
  ["Tricep Kickback","Triceps","Dumbbell","strength","Upper arm level with the floor, straighten and hold.","tricep kickbacks"],
  ["Bench Dips","Triceps","Bodyweight","strength","Keep hips close to the bench and shoulders down.","bench dip"],
  ["Squat","Legs","Barbell","strength","Brace first. Knees follow toes, hips below the knee if you can, chest up.","barbell squat"],
  ["Front Squat","Legs","Barbell","strength","Elbows high so the bar rests on the shoulders.",""],
  ["Goblet Squat","Legs","Dumbbell","strength","Hold the weight at your chest and sit between your knees.",""],
  ["Bodyweight Squat","Legs","Bodyweight","strength","Heels down, sit back, stand tall.","air squat|bodyweight squats"],
  ["Hack Squat","Legs","Machine","strength","Back flat on the pad. Go as deep as you can with heels down.",""],
  ["Leg Press","Legs","Machine","strength","Lower until just before your hips lift off the seat.",""],
  ["Leg Extension","Legs","Machine","strength","Line your knee up with the pivot and pause at the top.","leg extensions"],
  ["Leg Curl","Legs","Machine","strength","Hips stay down. Lower slower than you lift.","leg curls|hamstring curl|hamstring curls|lying leg curl|seated leg curl"],
  ["Romanian Deadlift","Legs","Barbell","strength","Push the hips back, soft knees, stop when the hamstrings are tight.","rdl|romanian deadlifts"],
  ["Sumo Deadlift","Legs","Barbell","strength","Wide stance, knees out over the toes, chest tall.",""],
  ["Walking Lunges","Legs","Dumbbell","strength","Long steps, back knee just above the floor.","lunges|lunge|walking lunge"],
  ["Bulgarian Split Squat","Legs","Dumbbell","strength","Back foot on a bench. Drop straight down.","split squat"],
  ["Step Ups","Legs","Dumbbell","strength","Drive through the front heel, not the back foot.","step up"],
  ["Hip Thrust","Legs","Barbell","strength","Chin tucked, ribs down, squeeze the glutes at the top.","hip thrusts"],
  ["Glute Bridge","Legs","Bodyweight","strength","Heels close, lift the hips and hold for a second.","glute bridges"],
  ["Hip Abduction","Legs","Machine","strength","Push the knees out and return slowly.",""],
  ["Calf Raise","Legs","Machine","strength","Full stretch at the bottom, pause at the top.","calf raises"],
  ["Plank","Abs","Bodyweight","duration","Squeeze the glutes and pull the ribs down. Stop when your hips sag.",""],
  ["Side Plank","Abs","Bodyweight","duration","Elbow under the shoulder, hips high.",""],
  ["Leg Raises","Abs","Bodyweight","strength","Lower back stays pressed down or tucked throughout.","leg raise|hanging leg raises"],
  ["Crunches","Abs","Bodyweight","strength","Curl the ribs to the hips. Do not pull on your neck.","crunch"],
  ["Cable Crunch","Abs","Cable","strength","Hips still, round the spine down against the weight.","cable crunches"],
  ["Russian Twist","Abs","Bodyweight","strength","Turn the ribcage, not just the arms.","russian twists"],
  ["Bicycle Crunch","Abs","Bodyweight","strength","Slow and controlled, opposite elbow to knee.","bicycle crunches"],
  ["Mountain Climbers","Abs","Bodyweight","duration","Hips level with the shoulders, quick knees.","mountain climber"],
  ["Dead Bug","Abs","Bodyweight","strength","Lower back flat on the floor. Opposite arm and leg.","dead bugs"],
  ["Ab Wheel Rollout","Abs","Other","strength","Only roll as far as you can keep your back from arching.","ab wheel|ab rollout"],
  ["Wrist Curl","Forearms","Dumbbell","strength","Forearms supported, full range at the wrist.","wrist curls"],
  ["Reverse Wrist Curl","Forearms","Dumbbell","strength","Palms down, lighter than you think.","reverse wrist curls"],
  ["Dead Hang","Forearms","Bodyweight","duration","Relaxed grip width, shoulders active.","deadhang"],
  ["Farmer Walk","Forearms","Dumbbell","carry","Tall posture, short quick steps.","farmers walk|farmer carry|farmer's walk"],
  ["Plate Pinch","Forearms","Other","duration","Smooth sides out, pinch with straight fingers.","plate pinches"],
  ["Neck Flexion","Neck","Other","strength","Very light and slow. Chin to chest.",""],
  ["Neck Extension","Neck","Other","strength","Very light and slow. No jerking.",""],
  ["Neck Lateral Flexion","Neck","Other","strength","Ear to shoulder, both sides.",""],
  ["Treadmill","Cardio","Machine","cardio","Pick a pace where you can still speak in short sentences.","incline treadmill|treadmill walk|treadmill run"],
  ["Running","Cardio","Other","cardio","Start easier than you want to.","run|jogging|outdoor run"],
  ["Walking","Cardio","Other","cardio","Brisk enough to warm up.","walk|brisk walk"],
  ["Cycling","Cardio","Machine","cardio","Saddle at hip height so the leg is almost straight at the bottom.","exercise bike|stationary bike|spin bike"],
  ["Rowing Machine","Cardio","Machine","cardio","Legs, then back, then arms. Reverse on the way in.","rower|rowing"],
  ["Elliptical","Cardio","Machine","cardio","Stand tall and use the handles.","cross trainer"],
  ["Stair Climber","Cardio","Machine","cardio","Do not hang on the rails.","stairmaster"],
  ["Skipping","Cardio","Other","cardio","Small jumps, turn from the wrists.","jump rope|skipping rope"],
  ["Battle Rope","Cardio","Other","duration","Slight squat, fast waves from the shoulders.","battle ropes"],
  ["Burpees","Cardio","Bodyweight","strength","Step back instead of jumping if your form slips.","burpee"],
  ["Jumping Jacks","Cardio","Bodyweight","duration","Light feet, full arm swing.","jumping jack"],
  ["Cat-Cow","Mobility","Bodyweight","strength","Move with your breath, one vertebra at a time.","cat cow"],
  ["Cobra Stretch","Mobility","Bodyweight","duration","Hips on the floor, long neck.",""],
  ["Hip Flexor Stretch","Mobility","Bodyweight","duration","Tuck the pelvis before you lean forward.",""],
  ["Hamstring Stretch","Mobility","Bodyweight","duration","Hinge at the hips with a flat back.",""],
  ["Child's Pose","Mobility","Bodyweight","duration","Knees wide, sink back, breathe into your sides.","childs pose"],
  ["Shoulder Dislocates","Mobility","Other","strength","Wide grip on a band or stick. Never force it.","shoulder dislocate"],
  ["Deep Breathing","Mobility","Bodyweight","duration","In for four, out for six.",""],
  ["Foam Rolling","Mobility","Other","duration","Slow passes, pause on tight spots.","foam roll"],
];

export const EXERCISE_DATABASE = rows.map(([name, muscleGroup, equipment, type, cue, aliases]) => ({
  name, muscleGroup, equipment, type, cue, aliases: aliases ? aliases.split("|") : [],
}));

export const MUSCLE_GROUPS = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Legs", "Abs", "Forearms", "Neck", "Cardio", "Mobility", "Custom"];
export const EQUIPMENT = ["Barbell", "Dumbbell", "Machine", "Cable", "Bodyweight", "Other"];

export function cleanExerciseText(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/dumbell/g, "dumbbell")
    .replace(/deldroid/g, "deltoid")
    .replace(/deltroid/g, "deltoid")
    .trim();
}

const LOOKUP = new Map();
for (const ex of EXERCISE_DATABASE) for (const key of [ex.name, ...ex.aliases]) if (!LOOKUP.has(cleanExerciseText(key))) LOOKUP.set(cleanExerciseText(key), ex);

export function findExercise(value = "") {
  return LOOKUP.get(cleanExerciseText(value)) || null;
}

export function normalizeExerciseName(value = "") {
  const match = findExercise(value);
  if (match) return match.name;

  const cleaned = String(value).trim().replace(/\s+/g, " ");
  if (!cleaned) return "Unnamed Exercise";
  return cleaned
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function getExerciseMuscleGroup(value = "") {
  return findExercise(value)?.muscleGroup || "Custom";
}

/** Decides which inputs a set has. Unknown names fall back to keywords. */
export function getExerciseType(value = "") {
  const known = findExercise(value);
  if (known) return known.type;
  const n = cleanExerciseText(value);
  if (/farmer|carry|sled/.test(n)) return "carry";
  if (/treadmill|cycling|skipping|running|jog|rowing machine|elliptical|swim/.test(n)) return "cardio";
  if (/plank|hang|stretch|breathing|hold|pose|mobility/.test(n)) return "duration";
  return "strength";
}
