import mongoose from "mongoose";

const projectSubmissionSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    projectTitle: { type: String, required: true },
    skillType: { type: String, enum: ["web_development", "cloud_computing"], required: true },
    githubRepoLink: { type: String, required: true },
    liveProjectLink: { type: String, default: "" },
    screenshotProofUrl: { type: String, default: "" },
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

export const ProjectSubmission = mongoose.model("ProjectSubmission", projectSubmissionSchema);
