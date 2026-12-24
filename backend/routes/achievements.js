import { Router } from "express";
import Workout from "../models/Workout.js";
import WeightEntry from "../models/WeightEntry.js";
import Measurement from "../models/Measurement.js";
import { requireAuth } from "../middleware/auth.js";
import { resolveToday } from "../lib/time.js";
import { summarizeWorkouts, levelFromPoints } from "../lib/stats.js";

const router = Router();
const LEG_MUSCLES = ["Legs", "Hamstrings", "Calves"];

router.use(requireAuth);

// Badges are computed from the user's real history, so they unlock automatically.
router.get("/", async (req, res) => {
  const today = resolveToday(req.query.today);
  const userId = req.user._id;
  const [workouts, weightCount, measurementCount] = await Promise.all([
    Workout.find({ userId }).lean(),
    WeightEntry.countDocuments({ userId }),
    Measurement.countDocuments({ userId }),
  ]);

  const summary = summarizeWorkouts(workouts, today);
  const prCount = workouts.reduce((sum, workout) => sum + (workout.prs?.length ?? 0), 0);
  const legWorkouts = workouts.filter(workout =>
    workout.exercises?.some(exercise => LEG_MUSCLES.includes(exercise.muscle)),
  ).length;
  const level = levelFromPoints(req.user.points);

  const definitions = [
    { id: "first-workout", icon: "⚡", label: "First Step", desc: "Complete your first workout", category: "Milestones", color: "var(--accent)", value: summary.totalWorkouts, target: 1 },
    { id: "workouts-10", icon: "🏋️", label: "Consistent", desc: "Complete 10 workouts", category: "Milestones", color: "var(--blue)", value: summary.totalWorkouts, target: 10 },
    { id: "workouts-50", icon: "🏆", label: "Committed", desc: "Complete 50 workouts", category: "Milestones", color: "var(--purple)", value: summary.totalWorkouts, target: 50 },
    { id: "workouts-100", icon: "💯", label: "Century", desc: "Complete 100 workouts", category: "Milestones", color: "var(--orange)", value: summary.totalWorkouts, target: 100 },
    { id: "legs-10", icon: "🦵", label: "Leg Day Hero", desc: "Complete 10 workouts with leg exercises", category: "Milestones", color: "var(--purple)", value: legWorkouts, target: 10 },
    { id: "kcal-10k", icon: "💪", label: "10K Calories", desc: "Burn 10,000 total calories", category: "Milestones", color: "var(--orange)", value: summary.totalCalories, target: 10000 },
    { id: "streak-7", icon: "🔥", label: "7 Day Streak", desc: "Train 7 days in a row", category: "Streaks", color: "var(--red)", value: summary.longestStreak, target: 7 },
    { id: "streak-30", icon: "🔥", label: "30 Day Streak", desc: "Train 30 days in a row", category: "Streaks", color: "var(--red)", value: summary.longestStreak, target: 30 },
    { id: "weekly-goal", icon: "🎯", label: "Goal Crusher", desc: "Hit your weekly workout target", category: "Goals", color: "var(--blue)", value: summary.weeklyWorkouts, target: req.user.goals.weeklyWorkouts },
    { id: "first-pr", icon: "🥇", label: "First PR", desc: "Set a new personal record", category: "Performance", color: "var(--accent)", value: prCount, target: 1 },
    { id: "volume-10k", icon: "🏋️", label: "Heavy Lifter", desc: "Lift 10,000 kg total volume", category: "Performance", color: "var(--teal)", value: summary.totalVolume, target: 10000 },
    { id: "weigh-in-5", icon: "⚖️", label: "Scale Watcher", desc: "Log your body weight 5 times", category: "Habits", color: "var(--blue)", value: weightCount, target: 5 },
    { id: "measure-1", icon: "📏", label: "Measured Up", desc: "Record your body measurements", category: "Habits", color: "var(--teal)", value: measurementCount, target: 1 },
    { id: "level-5", icon: "👑", label: "Level 5", desc: "Reach level 5", category: "Competitive", color: "var(--purple)", value: level, target: 5 },
    { id: "level-10", icon: "🎖️", label: "Level 10", desc: "Reach level 10", category: "Competitive", color: "var(--orange)", value: level, target: 10 },
  ];

  const badges = definitions.map(({ value, target, ...badge }) => ({
    ...badge,
    earned: value >= target,
    progress: Math.min(value, target),
    target,
  }));

  res.json({
    earned: badges.filter(badge => badge.earned).length,
    total: badges.length,
    badges,
  });
});

export default router;
