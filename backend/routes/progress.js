import { Router } from "express";
import WeightEntry from "../models/WeightEntry.js";
import Workout from "../models/Workout.js";
import Measurement from "../models/Measurement.js";
import { requireAuth } from "../middleware/auth.js";
import { body, clampNumber, httpError, toClient } from "../lib/http.js";
import { lastMonths, resolveToday } from "../lib/time.js";
import { bestWeightByExercise, currentStreak, estimate1RM, parseReps, parseWeight } from "../lib/stats.js";
import { serializeWorkout } from "./dashboard.js";

const router = Router();
const POINTS_PER_WORKOUT = 50;
const POINTS_PER_PR = 200;
const MEASUREMENT_KEYS = ["chest", "waist", "hips", "thighs", "arms", "calves"];
const round1 = n => Math.round(n * 10) / 10;

router.use(requireAuth);

// Analytics for the Progress page: strength curves, PRs, frequency and muscle split.
router.get("/", async (req, res) => {
  const today = resolveToday(req.query.today);
  const userId = req.user._id;
  const [weights, workouts, measurements] = await Promise.all([
    WeightEntry.find({ userId }).sort({ date: 1 }).lean(),
    Workout.find({ userId }).sort({ date: 1 }).lean(),
    Measurement.find({ userId }).sort({ date: 1 }).lean(),
  ]);

  const months = lastMonths(today, 12);
  const monthlyFrequency = months.map(month => ({
    month,
    sessions: workouts.filter(workout => workout.day.startsWith(month)).length,
  }));

  // Per exercise: best estimated 1RM for each month, plus how many sessions included it.
  const strengthMap = new Map();
  const prMap = new Map();
  const muscleSets = new Map();

  for (const workout of workouts) {
    const month = workout.day.slice(0, 7);
    for (const exercise of workout.exercises ?? []) {
      let counted = false;
      for (const set of exercise.sets ?? []) {
        if (!set.done) continue;
        muscleSets.set(exercise.muscle, (muscleSets.get(exercise.muscle) ?? 0) + 1);

        const weight = parseWeight(set.weight);
        const reps = parseReps(set.reps);
        if (!weight || !reps) continue;
        counted = true;

        const entry = strengthMap.get(exercise.name) ?? { name: exercise.name, sessions: 0, months: new Map() };
        entry.months.set(month, Math.max(entry.months.get(month) ?? 0, estimate1RM(weight, reps)));
        strengthMap.set(exercise.name, entry);

        const best = prMap.get(exercise.name);
        if (!best || weight > best.weight || (weight === best.weight && reps > best.reps)) {
          prMap.set(exercise.name, { exercise: exercise.name, weight, reps, day: workout.day });
        }
      }
      if (counted) strengthMap.get(exercise.name).sessions += 1;
    }
  }

  const strength = [...strengthMap.values()]
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 6)
    .map(entry => {
      const series = months
        .filter(month => entry.months.has(month))
        .map(month => ({ month, value: round1(entry.months.get(month)) }));
      const gain = series.length >= 2 ? round1(series.at(-1).value - series[0].value) : 0;
      return { name: entry.name, sessions: entry.sessions, series, gain };
    });

  const totalMuscleSets = [...muscleSets.values()].reduce((sum, value) => sum + value, 0);
  const muscleDistribution = [...muscleSets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, sets]) => ({ label, value: totalMuscleSets ? Math.round((sets / totalMuscleSets) * 100) : 0 }));

  const firstWorkoutDay = workouts[0]?.day;
  const firstWeightDay = weights[0]?.date;
  const trackingSince = [firstWorkoutDay, firstWeightDay].filter(Boolean).sort()[0] ?? null;

  res.json({
    today,
    trackingSince,
    totalSessions: workouts.length,
    weights: weights.map(entry => ({ date: entry.date, weight: entry.weight })),
    measurements: measurements.map(toClient),
    monthlyFrequency,
    strength,
    prs: [...prMap.values()].sort((a, b) => b.weight - a.weight).slice(0, 12),
    muscleDistribution,
  });
});

router.get("/workouts", async (req, res) => {
  const limit = clampNumber(req.query.limit, 1, 200, 50);
  const workouts = await Workout.find({ userId: req.user._id }).sort({ date: -1 }).limit(limit).lean();
  res.json(workouts.map(serializeWorkout));
});

router.post("/weight", async (req, res) => {
  const input = body(req);
  const weight = Number(input.weight);
  if (!Number.isFinite(weight) || weight <= 0 || weight > 500) {
    throw httpError(400, "Enter a valid weight between 0 and 500 kg.");
  }
  const date = resolveToday(input.date);
  const entry = await WeightEntry.findOneAndUpdate(
    { userId: req.user._id, date },
    { $set: { weight } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  res.status(201).json({ date: entry.date, weight: entry.weight });
});

router.post("/workouts", async (req, res) => {
  const input = body(req);
  const user = req.user;
  const userId = user._id;

  const exercises = (Array.isArray(input.exercises) ? input.exercises : []).slice(0, 30).map(exercise => ({
    name: String(exercise?.name ?? "").trim().slice(0, 80) || "Exercise",
    muscle: String(exercise?.muscle ?? "").trim().slice(0, 40) || "Full Body",
    sets: (Array.isArray(exercise?.sets) ? exercise.sets : []).slice(0, 30).map(set => ({
      weight: String(set?.weight ?? "0").slice(0, 20),
      reps: String(set?.reps ?? "0").slice(0, 20),
      done: Boolean(set?.done),
    })),
  })).filter(exercise => exercise.sets.length > 0);

  if (!exercises.length) throw httpError(400, "Add at least one exercise before saving.");

  const day = resolveToday(input.day);
  const parsedDate = input.date ? new Date(input.date) : new Date();
  const date = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

  const totalSets = exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0);
  const completedSets = exercises.reduce((sum, exercise) => sum + exercise.sets.filter(set => set.done).length, 0);

  // A PR is a completed weight that beats the user's previous best for that exercise.
  const previousBest = bestWeightByExercise(await Workout.find({ userId }).select("exercises").lean());
  const prs = exercises
    .filter(exercise => {
      const top = Math.max(0, ...exercise.sets.filter(set => set.done).map(set => parseWeight(set.weight)));
      return top > 0 && previousBest.has(exercise.name) && top > previousBest.get(exercise.name);
    })
    .map(exercise => exercise.name);

  const workout = await Workout.create({
    userId,
    name: String(input.name ?? "").trim().slice(0, 80) || "Workout",
    day,
    date,
    duration: Math.round(clampNumber(input.duration, 0, 600, 0)),
    calories: Math.round(clampNumber(input.calories, 0, 5000, 0)),
    completedSets,
    totalSets,
    exercises,
    prs,
  });

  const pointsEarned = POINTS_PER_WORKOUT + prs.length * POINTS_PER_PR;
  const allDays = await Workout.distinct("day", { userId });
  user.points += pointsEarned;
  user.streak = currentStreak(allDays, day);
  await user.save();

  res.status(201).json({
    workout: serializeWorkout(workout.toObject()),
    prs,
    pointsEarned,
    points: user.points,
    level: Math.floor(user.points / 1000) + 1,
    streak: user.streak,
  });
});

router.post("/measurements", async (req, res) => {
  const input = body(req);
  const updates = {};
  for (const key of MEASUREMENT_KEYS) {
    if (input[key] === undefined || input[key] === "" || input[key] === null) continue;
    const value = Number(input[key]);
    if (!Number.isFinite(value) || value <= 0 || value > 300) {
      throw httpError(400, `${key} must be a positive number of centimetres.`);
    }
    updates[key] = value;
  }
  if (!Object.keys(updates).length) throw httpError(400, "Enter at least one measurement.");

  const date = resolveToday(input.date);
  const entry = await Measurement.findOneAndUpdate(
    { userId: req.user._id, date },
    { $set: updates },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  res.status(201).json(toClient(entry));
});

export default router;
