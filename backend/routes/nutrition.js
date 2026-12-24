import { Router } from "express";
import FoodEntry from "../models/FoodEntry.js";
import DailyLog from "../models/DailyLog.js";
import { requireAuth } from "../middleware/auth.js";
import { body, clampNumber, cleanString, httpError, toClient } from "../lib/http.js";
import { addDays, lastDays, resolveToday, weekdayLabel } from "../lib/time.js";

const router = Router();
const MEALS = ["Breakfast", "Lunch", "Pre-workout", "Dinner", "Snack"];

router.use(requireAuth);

// One day of food and water, plus the user's daily targets.
router.get("/", async (req, res) => {
  const date = resolveToday(req.query.date);
  const userId = req.user._id;
  const [entries, log] = await Promise.all([
    FoodEntry.find({ userId, date }).sort({ createdAt: 1 }).lean(),
    DailyLog.findOne({ userId, date }).lean(),
  ]);

  const totals = entries.reduce(
    (sum, entry) => ({
      calories: sum.calories + entry.calories,
      protein: sum.protein + (entry.protein || 0),
      carbs: sum.carbs + (entry.carbs || 0),
      fat: sum.fat + (entry.fat || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  res.json({
    date,
    entries: entries.map(toClient),
    totals,
    water: { amountMl: log?.waterMl ?? 0, targetMl: req.user.goals.waterMl },
    goals: req.user.goals,
  });
});

router.post("/", async (req, res) => {
  const input = body(req);
  const name = cleanString(input.name, 100);
  const calories = Number(input.calories);
  if (!name) throw httpError(400, "Enter a food name.");
  if (!Number.isFinite(calories) || calories < 0 || calories > 10000) {
    throw httpError(400, "Enter a calorie value between 0 and 10,000.");
  }

  const entry = await FoodEntry.create({
    userId: req.user._id,
    date: resolveToday(input.date),
    name,
    meal: MEALS.includes(input.meal) ? input.meal : "Snack",
    calories,
    protein: clampNumber(input.protein, 0, 1000, 0),
    carbs: clampNumber(input.carbs, 0, 1000, 0),
    fat: clampNumber(input.fat, 0, 1000, 0),
    time: cleanString(input.time, 10),
  });
  res.status(201).json(toClient(entry.toObject()));
});

router.delete("/:id", async (req, res) => {
  const removed = await FoodEntry.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!removed) throw httpError(404, "That food entry no longer exists.");
  res.json({ ok: true });
});

// Adds (or subtracts, when negative) water for a day and never goes below zero.
router.post("/water", async (req, res) => {
  const input = body(req);
  const amount = clampNumber(input.amountMl ?? 250, -2000, 2000, 250);
  const date = resolveToday(input.date);
  const userId = req.user._id;

  const current = await DailyLog.findOne({ userId, date }).lean();
  const waterMl = Math.max(0, (current?.waterMl ?? 0) + amount);
  await DailyLog.updateOne({ userId, date }, { $set: { waterMl } }, { upsert: true });
  res.json({ date, amountMl: waterMl, targetMl: req.user.goals.waterMl });
});

// Calories per day for the last N days (zero-filled) for the weekly chart.
router.get("/history", async (req, res) => {
  const today = resolveToday(req.query.today);
  const days = Math.min(31, Math.max(1, Number(req.query.days) || 7));
  const from = addDays(today, -(days - 1));
  const rows = await FoodEntry.aggregate([
    { $match: { userId: req.user._id, date: { $gte: from, $lte: today } } },
    { $group: { _id: "$date", calories: { $sum: "$calories" }, protein: { $sum: "$protein" } } },
  ]);
  const byDay = new Map(rows.map(row => [row._id, row]));
  res.json(
    lastDays(today, days).map(day => ({
      date: day,
      label: weekdayLabel(day),
      calories: Math.round(byDay.get(day)?.calories ?? 0),
      protein: Math.round(byDay.get(day)?.protein ?? 0),
    })),
  );
});

export default router;
