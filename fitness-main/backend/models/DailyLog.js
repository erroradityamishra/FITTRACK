import mongoose from "mongoose";

const { Schema, Types } = mongoose;

// Per-day water intake (one document per user per day).
const dailyLogSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true },
    waterMl: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

dailyLogSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.models.DailyLog || mongoose.model("DailyLog", dailyLogSchema);
