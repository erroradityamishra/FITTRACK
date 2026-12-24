import mongoose from "mongoose";

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    username: { type: String, trim: true, lowercase: true, maxlength: 30, default: "" },
    passwordHash: { type: String, required: true, select: false },
    heightCm: { type: Number, min: 50, max: 300 },
    goal: { type: String, trim: true, maxlength: 40, default: "" },
    targetWeight: { type: Number, min: 20, max: 400 },
    points: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    goals: {
      calories: { type: Number, default: 2400 },
      protein: { type: Number, default: 180 },
      carbs: { type: Number, default: 240 },
      fat: { type: Number, default: 65 },
      waterMl: { type: Number, default: 3500 },
      weeklyWorkouts: { type: Number, default: 5 },
      weeklyBurnKcal: { type: Number, default: 3500 },
    },
    preferences: {
      notifications: { type: Boolean, default: true },
      streakAlerts: { type: Boolean, default: true },
      sounds: { type: Boolean, default: false },
      publicProfile: { type: Boolean, default: true },
      leaderboard: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);

export default mongoose.models.User || mongoose.model("User", userSchema);
