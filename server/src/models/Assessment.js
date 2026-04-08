import mongoose from "mongoose";

const assessmentSchema = new mongoose.Schema(
  {
    skill: { type: mongoose.Schema.Types.ObjectId, ref: "Skill", required: true },
    title: { type: String, required: true },
    level: { type: Number, min: 1, max: 10, default: null },
    levels: [{ type: String, trim: true }],
    assessmentType: { type: String, enum: ["mcq", "programming"], required: true },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
    creditPoints: { type: Number, min: 0, default: 0 },
    passPercentage: { type: Number, default: 80 },
    questionCount: { type: Number, min: 1, max: 20, default: 20 },
    timeLimitMinutes: { type: Number, min: 1, max: 180, default: 30 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

assessmentSchema.index(
  { skill: 1, assessmentType: 1, level: 1 },
  {
    unique: true,
    partialFilterExpression: { level: { $type: "number" } }
  }
);

assessmentSchema.index(
  { skill: 1, assessmentType: 1 },
  {
    unique: true,
    partialFilterExpression: { level: null }
  }
);

export const Assessment = mongoose.model("Assessment", assessmentSchema);
