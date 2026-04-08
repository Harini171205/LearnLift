import mongoose from "mongoose";

const assessmentSchema = new mongoose.Schema(
  {
    skill: { type: mongoose.Schema.Types.ObjectId, ref: "Skill", required: true },
    title: { type: String, required: true },
    level: { type: Number, min: 1, max: 10, required: true },
    assessmentType: { type: String, enum: ["mcq", "programming"], required: true },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
    passPercentage: { type: Number, default: 80 },
    questionCount: { type: Number, min: 1, max: 20, default: 20 },
    timeLimitMinutes: { type: Number, min: 1, max: 180, default: 30 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

assessmentSchema.index({ skill: 1, level: 1 }, { unique: true });

export const Assessment = mongoose.model("Assessment", assessmentSchema);
