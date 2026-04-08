import mongoose from "mongoose";

const competitionSubmissionSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    opportunity: { type: mongoose.Schema.Types.ObjectId, ref: "Opportunity", required: true },
    competitionTitle: { type: String, required: true },
    organizerName: { type: String, required: true },
    achievementNote: { type: String, default: "" },
    proofFileUrl: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },
    reviewNotes: { type: String, default: "" },
    creditsAssigned: { type: Number, default: 0 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Student" }
  },
  { timestamps: true }
);

export const CompetitionSubmission = mongoose.model("CompetitionSubmission", competitionSubmissionSchema);