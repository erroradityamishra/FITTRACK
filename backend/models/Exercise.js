import mongoose from "mongoose";

const { Schema, Types } = mongoose;

// Custom exercises created by a user. Built-in library entries live in lib/exerciseLibrary.js.
const exerciseSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    muscle: { type: String, default: "Full Body", maxlength: 40 },
    type: { type: String, default: "Compound", maxlength: 20 },
    eq: { type: String, default: "Other", maxlength: 40 },
    diff: { type: String, default: "Beginner", maxlength: 20 },
  },
  { timestamps: true },
);

export default mongoose.models.Exercise || mongoose.model("Exercise", exerciseSchema);
