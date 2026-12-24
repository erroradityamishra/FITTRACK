import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Workout from "../models/Workout.js";
import WeightEntry from "../models/WeightEntry.js";
import FoodEntry from "../models/FoodEntry.js";
import DailyLog from "../models/DailyLog.js";
import Measurement from "../models/Measurement.js";
import Exercise from "../models/Exercise.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { publicUser } from "../lib/user.js";
import { body, cleanString, httpError } from "../lib/http.js";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function usernameFromEmail(email) {
  return email.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 30) || "athlete";
}

router.post("/signup", async (req, res) => {
  const input = body(req);
  const name = cleanString(input.name, 80);
  const email = cleanString(input.email, 120).toLowerCase();
  const password = String(input.password ?? "");

  if (name.length < 2) throw httpError(400, "Please enter your name (at least 2 characters).");
  if (!EMAIL_RE.test(email)) throw httpError(400, "Please enter a valid email address.");
  if (password.length < 8) throw httpError(400, "Password must be at least 8 characters.");

  if (await User.exists({ email })) {
    throw httpError(409, "An account with this email already exists. Try signing in instead.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash, username: usernameFromEmail(email) });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post("/login", async (req, res) => {
  const input = body(req);
  const email = cleanString(input.email, 120).toLowerCase();
  const password = String(input.password ?? "");
  if (!email || !password) throw httpError(400, "Enter your email and password.");

  const user = await User.findOne({ email }).select("+passwordHash");
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw httpError(401, "Invalid email or password.");

  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.patch("/password", requireAuth, async (req, res) => {
  const input = body(req);
  const currentPassword = String(input.currentPassword ?? "");
  const newPassword = String(input.newPassword ?? "");
  if (newPassword.length < 8) throw httpError(400, "New password must be at least 8 characters.");

  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw httpError(400, "Your current password is incorrect.");
  }
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ ok: true });
});

router.delete("/account", requireAuth, async (req, res) => {
  const password = String(body(req).password ?? "");
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw httpError(400, "Enter your password to delete your account.");
  }

  const userId = user._id;
  await Promise.all([
    Workout.deleteMany({ userId }),
    WeightEntry.deleteMany({ userId }),
    FoodEntry.deleteMany({ userId }),
    DailyLog.deleteMany({ userId }),
    Measurement.deleteMany({ userId }),
    Exercise.deleteMany({ userId }),
  ]);
  await User.deleteOne({ _id: userId });
  res.json({ ok: true });
});

export default router;
