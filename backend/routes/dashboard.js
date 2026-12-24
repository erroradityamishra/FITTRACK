import { Router } from "express";
import User from "../models/User.js";
import Workout from "../models/Workout.js";
import WeightEntry from "../models/WeightEntry.js";
import Measurement from "../models/Measurement.js";
import FoodEntry from "../models/FoodEntry.js";
import Exercise from "../models/Exercise.js";
import { requireAuth } from "../middleware/auth.js";
import { publicUser } from "../lib/user.js";
import { body, clampNumber, cleanString, httpError, toClient } from "../lib/http.js";
import { lastDays, resolveToday, weekdayLabel } from "../lib/time.js";
import { summarizeWorkouts, parseWeight, workoutVolume } from "../lib/stats.js";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const round1 = n => Math.round(n * 10) / 10;

router.use(requireAuth);

function serializeWorkout(workout) {
  const { _id, __v, userId, ...rest } = workout;
  return { id: String(_id), ...rest, volume: Math.round(workoutVolume(workout)) };
}

// Everything the dashboard shows, computed from the user's own records.
router.get("/", async (req, res) => {
  const today = resolveToday(req.query.today);
  const userId = req.user._id;

  const [weights, workouts, measurements] = await Promise.all([
    WeightEntry.find({ userId }).sort({ date: 1 }).lean(),
    Workout.find({ userId }).sort({ date: -1 }).lean(),
    Measurement.find({ userId }).sort({ date: 1 }).lean(),
  ]);

  const stats = summarizeWorkouts(workouts, today);
  const weeklyActivity = lastDays(today, 7).map(day => {
    const dayWorkouts = workouts.filter(workout => workout.day === day);
    return {
      day,
      label: weekdayLabel(day),
      workouts: dayWorkouts.length,
      calories: dayWorkouts.reduce((total, workout) => total + (workout.calories || 0), 0),
    };
  });

  const start = weights[0]?.weight ?? null;
  const current = weights.at(-1)?.weight ?? null;
  const target = req.user.targetWeight ?? null;
  const goalProgress =
    start !== null && current !== null && target !== null && start !== target
      ? {
          start,
          current,
          target,
          remaining: round1(current - target),
          percent: Math.round(Math.min(100, Math.max(0, ((start - current) / (start - target)) * 100))),
        }
      : null;

  res.json({
    today,
    profile: publicUser(req.user),
    stats,
    weights: weights.map(entry => ({ date: entry.date, weight: entry.weight })),
    workouts: workouts.slice(0, 50).map(serializeWorkout),
    weeklyActivity,
    goalProgress,
    firstMeasurement: measurements[0] ? toClient(measurements[0]) : null,
    latestMeasurement: measurements.at(-1) ? toClient(measurements.at(-1)) : null,
  });
});

router.patch("/profile", async (req, res) => {
  const input = body(req);
  const user = req.user;
  const changed = [];

  if (input.name !== undefined) {
    const name = cleanString(input.name, 80);
    if (name.length < 2) throw httpError(400, "Name must be at least 2 characters.");
    user.name = name;
    changed.push("name");
  }
  if (input.email !== undefined) {
    const email = cleanString(input.email, 120).toLowerCase();
    if (!EMAIL_RE.test(email)) throw httpError(400, "Please enter a valid email address.");
    if (email !== user.email && (await User.exists({ email }))) {
      throw httpError(409, "That email is already used by another account.");
    }
    user.email = email;
    changed.push("email");
  }
  if (input.username !== undefined) {
    user.username = cleanString(input.username, 30).toLowerCase().replace(/[^a-z0-9_]/g, "");
    changed.push("username");
  }
  if (input.heightCm !== undefined) {
    if (input.heightCm === null || input.heightCm === "") {
      user.heightCm = undefined;
    } else {
      const heightCm = Number(input.heightCm);
      if (!Number.isFinite(heightCm) || heightCm < 50 || heightCm > 300) {
        throw httpError(400, "Height must be between 50 and 300 cm.");
      }
      user.heightCm = heightCm;
    }
    changed.push("heightCm");
  }
  if (input.targetWeight !== undefined) {
    if (input.targetWeight === null || input.targetWeight === "") {
      user.targetWeight = undefined;
    } else {
      const targetWeight = Number(input.targetWeight);
      if (!Number.isFinite(targetWeight) || targetWeight < 20 || targetWeight > 400) {
        throw httpError(400, "Target weight must be between 20 and 400 kg.");
      }
      user.targetWeight = targetWeight;
    }
    changed.push("targetWeight");
  }
  if (input.goal !== undefined) {
    user.goal = cleanString(input.goal, 40);
    changed.push("goal");
  }

  if (!changed.length) throw httpError(400, "Provide a profile field to update.");
  await user.save();
  res.json(publicUser(user));
});

const GOAL_LIMITS = {
  calories: [500, 10000],
  protein: [0, 1000],
  carbs: [0, 1500],
  fat: [0, 500],
  waterMl: [500, 10000],
  weeklyWorkouts: [1, 14],
  weeklyBurnKcal: [100, 50000],
};

router.patch("/goals", async (req, res) => {
  const input = body(req);
  const user = req.user;
  let changed = 0;
  for (const [key, [min, max]] of Object.entries(GOAL_LIMITS)) {
    if (input[key] === undefined) continue;
    const value = Number(input[key]);
    if (!Number.isFinite(value) || value < min || value > max) {
      throw httpError(400, `${key} must be between ${min} and ${max}.`);
    }
    user.goals[key] = value;
    changed += 1;
  }
  if (!changed) throw httpError(400, "Provide a goal to update.");
  await user.save();
  res.json(publicUser(user));
});

const PREFERENCE_KEYS = ["notifications", "streakAlerts", "sounds", "publicProfile", "leaderboard"];

router.patch("/preferences", async (req, res) => {
  const input = body(req);
  const user = req.user;
  let changed = 0;
  for (const key of PREFERENCE_KEYS) {
    if (typeof input[key] === "boolean") {
      user.preferences[key] = input[key];
      changed += 1;
    }
  }
  if (!changed) throw httpError(400, "Provide a preference to update.");
  await user.save();
  res.json(publicUser(user));
});

// Downloads everything stored for the signed-in user as one JSON file.
router.get("/export", async (req, res) => {
  const userId = req.user._id;
  const [workouts, weights, measurements, foods, exercises] = await Promise.all([
    Workout.find({ userId }).sort({ date: 1 }).lean(),
    WeightEntry.find({ userId }).sort({ date: 1 }).lean(),
    Measurement.find({ userId }).sort({ date: 1 }).lean(),
    FoodEntry.find({ userId }).sort({ date: 1 }).lean(),
    Exercise.find({ userId }).lean(),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    profile: publicUser(req.user),
    workouts: workouts.map(serializeWorkout),
    weights: weights.map(w => ({ date: w.date, weight: w.weight })),
    measurements: measurements.map(toClient),
    foods: foods.map(toClient),
    customExercises: exercises.map(toClient),
  };

  res.setHeader("Content-Disposition", `attachment; filename="fittrack-export-${resolveToday()}.json"`);
  res.json(payload);
});

export { serializeWorkout };
export default router;
