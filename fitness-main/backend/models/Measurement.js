import mongoose from "mongoose";

const { Schema, Types } = mongoose;

const measurementSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true },
    chest: { type: Number, min: 0, max: 300 },
    waist: { type: Number, min: 0, max: 300 },
    hips: { type: Number, min: 0, max: 300 },
    thighs: { type: Number, min: 0, max: 200 },
    arms: { type: Number, min: 0, max: 200 },
    calves: { type: Number, min: 0, max: 200 },
  },
  { timestamps: true },
);

export default mongoose.models.Measurement || mongoose.model("Measurement", measurementSchema);
