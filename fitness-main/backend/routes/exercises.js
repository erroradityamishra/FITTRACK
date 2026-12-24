import { Router } from "express";
import Exercise from "../models/Exercise.js";
import { requireAuth } from "../middleware/auth.js";
import { DEFAULT_EXERCISES } from "../lib/exerciseLibrary.js";
import { body, cleanString, httpError, toClient } from "../lib/http.js";

const router = Router();
const TYPES = ["Compound", "Isolation"];
const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];

router.use(requireAuth);

// Built-in library first, then the user's custom exercises.
router.get("/", async (req, res) => {
  const custom = await Exercise.find({ userId: req.user._id }).sort({ createdAt: 1 }).lean();
  res.json([...DEFAULT_EXERCISES, ...custom.map(toClient)]);
});

router.post("/", async (req, res) => {
  const input = body(req);
  const name = cleanString(input.name, 80);
  if (!name) throw httpError(400, "Exercise name is required.");

  const exercise = await Exercise.create({
    userId: req.user._id,
    name,
    muscle: cleanString(input.muscle, 40) || "Full Body",
    type: TYPES.includes(input.type) ? input.type : "Compound",
    eq: cleanString(input.eq, 40) || "Other",
    diff: DIFFICULTIES.includes(input.diff) ? input.diff : "Beginner",
  });
  res.status(201).json(toClient(exercise.toObject()));
});

export default router;
