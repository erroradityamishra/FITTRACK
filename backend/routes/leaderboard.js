import { Router } from "express";
import User from "../models/User.js";
import Workout from "../models/Workout.js";
import { requireAuth } from "../middleware/auth.js";
import { initialsOf } from "../lib/user.js";
import { addDays, resolveToday } from "../lib/time.js";
import { levelFromPoints } from "../lib/stats.js";

const router = Router();
const PERIODS = ["weekly", "monthly", "alltime"];

router.use(requireAuth);

// Ranks users who opted into the leaderboard. Weekly and monthly rank by sessions
// completed in the window; all-time ranks by total XP.
router.get("/", async (req, res) => {
  const period = PERIODS.includes(req.query.period) ? req.query.period : "weekly";
  const today = resolveToday(req.query.today);
  const from = period === "weekly" ? addDays(today, -6) : period === "monthly" ? addDays(today, -29) : null;
  const match = from ? { day: { $gte: from, $lte: today } } : {};

  const [rows, users] = await Promise.all([
    Workout.aggregate([
      { $match: match },
      { $group: { _id: "$userId", sessions: { $sum: 1 }, calories: { $sum: "$calories" } } },
    ]),
    User.find({ "preferences.leaderboard": true }).select("name username points streak").lean(),
  ]);

  const stats = new Map(rows.map(row => [String(row._id), row]));
  const myId = String(req.user._id);

  const entries = users
    .map(user => {
      const id = String(user._id);
      const row = stats.get(id) ?? { sessions: 0, calories: 0 };
      const score = period === "alltime" ? user.points : row.sessions * 50;
      return {
        id,
        name: user.name,
        username: user.username || "",
        initials: initialsOf(user.name),
        level: levelFromPoints(user.points),
        score,
        sessions: row.sessions,
        calories: Math.round(row.calories),
        streak: user.streak,
        isMe: id === myId,
      };
    })
    .filter(entry => entry.score > 0 || entry.isMe)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, 50)
    .map((entry, index) => ({ rank: index + 1, ...entry }));

  res.json({
    period,
    from,
    to: today,
    entries,
    me: entries.find(entry => entry.isMe) ?? null,
    hiddenFromBoard: !req.user.preferences.leaderboard,
  });
});

export default router;
