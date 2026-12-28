// ex(name, sets, target): target is a hint shown in empty inputs ("8", "60", "8-10").
// Durations are seconds, cardio is minutes, carries are metres.
import { getExerciseType, getExerciseMuscleGroup } from "./exerciseDatabase.js";

const ex = (name, sets, target) => ({ name, type: getExerciseType(name), muscleGroup: getExerciseMuscleGroup(name), target: String(target), sets: Array.from({ length: sets }, () => ({})) });
const finishers = [ex("Dead Hang", 3, 45), ex("Skipping", 1, 5), ex("Treadmill", 1, 12)];

export const PROGRAMS = [
  { id: "split", name: "Push Pull Legs", level: "Intermediate", days: 6, about: "Six focused days with cardio finishers. The original GymTrack split." },
  { id: "fullbody", name: "Full Body Start", level: "Beginner", days: 3, about: "Three sessions a week built on the basic lifts. The best place to begin." },
  { id: "upperlower", name: "Upper / Lower", level: "Intermediate", days: 4, about: "Every muscle twice a week in four sessions." },
  { id: "home", name: "No-Equipment Home", level: "All levels", days: 3, about: "Bodyweight only. A floor and twenty-five minutes." },
];

export const workoutPlans = [
  { id: "chest-triceps-a", program: "split", name: "Chest + Triceps A", focus: "Barbell chest strength, triceps and abs", day: 1,
    exercises: [ex("Flat Bench Press", 4, 8), ex("Incline Bench Press", 3, 10), ex("Decline Bench Press", 3, 10), ex("Chest Fly", 3, 12), ex("Tricep Pushdown", 3, 12), ex("Overhead Tricep Extension", 3, 12), ex("Skull Crushers", 3, 12), ex("Leg Raises", 3, 15), ex("Plank", 3, 60), ...finishers] },
  { id: "back-biceps-a", program: "split", name: "Back + Biceps A", focus: "Back width, deadlift strength, biceps and neck", day: 2,
    exercises: [ex("Pull Ups", 3, 10), ex("Deadlift", 4, 6), ex("Wide Grip Lat Pulldown", 3, 10), ex("Lat Pulldown", 3, 12), ex("Barbell Row", 3, 8), ex("Barbell Curl", 3, 12), ex("Hammer Curl", 3, 12), ex("Chin Ups", 2, 8), ex("Neck Flexion", 2, 15), ex("Neck Extension", 2, 15), ...finishers] },
  { id: "legs-shoulders-a", program: "split", name: "Legs + Shoulders A", focus: "Leg strength, delts, traps and forearms", day: 3,
    exercises: [ex("Squat", 4, 8), ex("Leg Press", 3, 12), ex("Leg Curl", 3, 12), ex("Calf Raise", 4, 15), ex("Dumbbell Shoulder Press", 3, 10), ex("Lateral Raise", 3, 15), ex("Front Raise", 3, 15), ex("Face Pull", 3, 15), ex("Shrugs", 3, 12), ex("Wrist Curl", 2, 20), ex("Reverse Wrist Curl", 2, 20), ...finishers] },
  { id: "chest-triceps-b", program: "split", name: "Chest + Triceps B", focus: "Dumbbell chest variation, triceps and abs", day: 4,
    exercises: [ex("Flat Dumbbell Press", 4, 10), ex("Incline Dumbbell Press", 3, 10), ex("Cable Fly", 3, 12), ex("Dips", 3, 10), ex("Rope Pushdown", 3, 12), ex("Overhead Tricep Extension", 3, 12), ex("Reverse Grip Tricep Pushdown", 2, 12), ex("Cable Crunch", 3, 15), ex("Russian Twist", 3, 20), ...finishers] },
  { id: "back-biceps-b", program: "split", name: "Back + Biceps B", focus: "Back thickness, rowing variation and biceps", day: 5,
    exercises: [ex("Chin Ups", 3, 8), ex("Deadlift", 3, 6), ex("T-Bar Row", 3, 10), ex("Close Grip Lat Pulldown", 3, 12), ex("One Arm Dumbbell Row", 3, 12), ex("EZ Bar Curl", 3, 12), ex("Incline Dumbbell Curl", 3, 12), ex("Neck Lateral Flexion", 2, 15), ex("Neck Extension", 2, 15), ...finishers] },
  { id: "legs-shoulders-b", program: "split", name: "Legs + Shoulders B", focus: "Leg volume, shoulders, traps and grip", day: 6,
    exercises: [ex("Romanian Deadlift", 4, 10), ex("Walking Lunges", 3, 12), ex("Leg Extension", 3, 15), ex("Calf Raise", 4, 15), ex("Arnold Press", 3, 10), ex("Rear Delt Fly", 3, 15), ex("Face Pull", 3, 15), ex("Shrugs", 3, 12), ex("Farmer Walk", 3, 30), ex("Plate Pinch", 3, 30), ...finishers] },
  { id: "mobility-recovery", program: "split", name: "Mobility + Recovery", focus: "Flexibility, posture and easy movement", day: 0,
    exercises: [ex("Cat-Cow", 2, 15), ex("Cobra Stretch", 2, 30), ex("Hip Flexor Stretch", 2, 30), ex("Shoulder Dislocates", 2, 15), ex("Walking", 1, 20), ex("Deep Breathing", 1, 300)] },

  { id: "fb-a", program: "fullbody", name: "Full Body A", focus: "Squat, bench and row", day: 1,
    exercises: [ex("Squat", 3, 8), ex("Flat Bench Press", 3, 8), ex("Seated Row", 3, 10), ex("Lateral Raise", 2, 12), ex("Plank", 3, 40)] },
  { id: "fb-b", program: "fullbody", name: "Full Body B", focus: "Hinge, press and pull", day: 3,
    exercises: [ex("Romanian Deadlift", 3, 10), ex("Dumbbell Shoulder Press", 3, 10), ex("Lat Pulldown", 3, 10), ex("Leg Extension", 2, 12), ex("Dead Bug", 3, 10)] },
  { id: "fb-c", program: "fullbody", name: "Full Body C", focus: "Legs, chest and arms", day: 5,
    exercises: [ex("Leg Press", 3, 12), ex("Flat Dumbbell Press", 3, 10), ex("One Arm Dumbbell Row", 3, 10), ex("Dumbbell Curl", 2, 12), ex("Tricep Pushdown", 2, 12)] },

  { id: "ul-u1", program: "upperlower", name: "Upper 1", focus: "Heavy press and row", day: 1,
    exercises: [ex("Flat Bench Press", 4, 6), ex("Barbell Row", 4, 6), ex("Dumbbell Shoulder Press", 3, 10), ex("Lat Pulldown", 3, 10), ex("Dumbbell Curl", 3, 12), ex("Rope Pushdown", 3, 12)] },
  { id: "ul-l1", program: "upperlower", name: "Lower 1", focus: "Heavy squat", day: 2,
    exercises: [ex("Squat", 4, 6), ex("Romanian Deadlift", 3, 8), ex("Leg Press", 3, 10), ex("Leg Curl", 3, 12), ex("Calf Raise", 4, 12), ex("Cable Crunch", 3, 12)] },
  { id: "ul-u2", program: "upperlower", name: "Upper 2", focus: "Volume for chest, back and arms", day: 4,
    exercises: [ex("Incline Bench Press", 4, 10), ex("Pull Ups", 4, 8), ex("Cable Fly", 3, 12), ex("Seated Row", 3, 12), ex("Lateral Raise", 3, 15), ex("Hammer Curl", 3, 12), ex("Skull Crushers", 3, 12)] },
  { id: "ul-l2", program: "upperlower", name: "Lower 2", focus: "Deadlift and single-leg work", day: 5,
    exercises: [ex("Deadlift", 3, 5), ex("Bulgarian Split Squat", 3, 10), ex("Leg Extension", 3, 15), ex("Hip Thrust", 3, 10), ex("Calf Raise", 4, 15), ex("Leg Raises", 3, 12)] },

  { id: "home-a", program: "home", name: "Home A", focus: "Legs and push", day: 1,
    exercises: [ex("Bodyweight Squat", 4, 20), ex("Push Ups", 4, 12), ex("Glute Bridge", 3, 15), ex("Mountain Climbers", 3, 30), ex("Plank", 3, 45)] },
  { id: "home-b", program: "home", name: "Home B", focus: "Single leg and core", day: 3,
    exercises: [ex("Walking Lunges", 4, 12), ex("Bench Dips", 3, 12), ex("Bicycle Crunch", 3, 20), ex("Side Plank", 3, 30), ex("Jumping Jacks", 3, 45)] },
  { id: "home-c", program: "home", name: "Home C", focus: "Conditioning", day: 5,
    exercises: [ex("Burpees", 4, 10), ex("Bodyweight Squat", 3, 25), ex("Push Ups", 3, 15), ex("Leg Raises", 3, 12), ex("Hip Flexor Stretch", 2, 30)] },
];
