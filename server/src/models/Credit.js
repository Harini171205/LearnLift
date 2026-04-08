import mongoose from "mongoose";

const creditSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    sourceType: {
      type: String,
      enum: ["assessment", "certification", "internship", "competition", "project"],
      required: true
    },
    sourceId: { type: mongoose.Schema.Types.ObjectId, required: true },
    points: { type: Number, required: true },
    remarks: { type: String, default: "" }
  },
  { timestamps: true }
);

export const Credit = mongoose.model("Credit", creditSchema);
