import mongoose from "mongoose";

const { Schema, Types } = mongoose;

const weightSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true }, // local day, YYYY-MM-DD
    weight: { type: Number, required: true, min: 1, max: 500 },
  },
  { timestamps: true },
);

// One entry per user per day (logging again replaces that day's value).
weightSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.models.WeightEntry || mongoose.model("WeightEntry", weightSchema);
