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
    requestedCredits: { type: Number, default: 0 },
    reviewStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },
    videoUrl: { type: String, default: "" },
    video_url: { type: String, default: "" },
    reviewFeedback: { type: String, default: "" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Student", default: null },
    reviewedAt: { type: Date, default: null },
    aiReviewRequired: { type: Boolean, default: false },
    proctoring: {
      samplesAnalyzed: { type: Number, default: 0 },
      noFaceEvents: { type: Number, default: 0 },
      multiFaceEvents: { type: Number, default: 0 },
      identityLowEvents: { type: Number, default: 0 },
      highestRiskScore: { type: Number, default: 0 },
      finalRiskScore: { type: Number, default: 0 },
      lastIdentityConfidence: { type: Number, default: null },
      latestAlert: { type: String, default: "" }
    },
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
