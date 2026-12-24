import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import progressRoutes from "./routes/progress.js";
import exerciseRoutes from "./routes/exercises.js";
import nutritionRoutes from "./routes/nutrition.js";
import leaderboardRoutes from "./routes/leaderboard.js";
import achievementRoutes from "./routes/achievements.js";
import { errorHandler, notFound } from "./middleware/errors.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Make sure MongoDB is connected before any data route runs.
app.use("/api", async (req, res, next) => {
  if (req.path === "/health") return next();
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/exercises", exerciseRoutes);
app.use("/api/nutrition", nutritionRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/achievements", achievementRoutes);
app.use("/api", notFound);
app.use(errorHandler);

export default app;
