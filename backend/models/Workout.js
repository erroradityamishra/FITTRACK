import mongoose from "mongoose";

const { Schema, Types } = mongoose;

const setSchema = new Schema(
  {
    weight: { type: String, default: "0", maxlength: 20 },
    reps: { type: String, default: "0", maxlength: 20 },
    done: { type: Boolean, default: false },
  },
  { _id: false },
);

const exerciseSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    muscle: { type: String, default: "Full Body", maxlength: 40 },
    sets: { type: [setSchema], default: [] },
  },
  { _id: false },
);

const workoutSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, default: "Workout", trim: true, maxlength: 80 },
    day: { type: String, required: true }, // local day, YYYY-MM-DD
    date: { type: Date, required: true, default: () => new Date() },
    duration: { type: Number, default: 0, min: 0 },
    calories: { type: Number, default: 0, min: 0 },
    completedSets: { type: Number, default: 0, min: 0 },
    totalSets: { type: Number, default: 0, min: 0 },
    exercises: { type: [exerciseSchema], default: [] },
    prs: { type: [String], default: [] }, // exercise names where this session set a new best
  },
  { timestamps: true },
);

workoutSchema.index({ userId: 1, date: -1 });

export default mongoose.models.Workout || mongoose.model("Workout", workoutSchema);
