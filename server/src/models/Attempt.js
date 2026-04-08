import mongoose from "mongoose";

const attemptSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    assessment: { type: mongoose.Schema.Types.ObjectId, ref: "Assessment", required: true },
    attemptNumber: { type: Number, required: true },
    score: { type: Number, required: true },
    timeTakenInSeconds: { type: Number, required: true },
    levelCompleted: { type: Number, min: 1, max: 10, required: true },
    passed: { type: Boolean, required: true },
    creditsAwarded: { type: Number, default: 0 },
    metadata: {
      selectedOptions: [{ type: String }],
      codeSubmission: { type: String },
      answers: { type: mongoose.Schema.Types.Mixed },
      questionIds: [{ type: String }]
    }
  },
  { timestamps: true }
);

attemptSchema.index({ student: 1, assessment: 1, attemptNumber: 1 }, { unique: true });

export const Attempt = mongoose.model("Attempt", attemptSchema);
