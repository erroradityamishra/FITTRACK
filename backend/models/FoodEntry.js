import mongoose from "mongoose";

const { Schema, Types } = mongoose;

const foodSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true }, // local day, YYYY-MM-DD
    name: { type: String, required: true, trim: true, maxlength: 100 },
    meal: { type: String, enum: ["Breakfast", "Lunch", "Pre-workout", "Dinner", "Snack"], default: "Snack" },
    calories: { type: Number, required: true, min: 0, max: 10000 },
    protein: { type: Number, default: 0, min: 0, max: 1000 },
    carbs: { type: Number, default: 0, min: 0, max: 1000 },
    fat: { type: Number, default: 0, min: 0, max: 1000 },
    time: { type: String, default: "" },
  },
  { timestamps: true },
);

foodSchema.index({ userId: 1, date: 1 });

export default mongoose.models.FoodEntry || mongoose.model("FoodEntry", foodSchema);
