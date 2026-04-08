import mongoose from "mongoose";

const certificationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    opportunity: { type: mongoose.Schema.Types.ObjectId, ref: "Opportunity", required: true },
    certificateTitle: { type: String, required: true },
    platformName: { type: String, required: true },
    level: { type: String, enum: ["basic", "advanced"], required: true },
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

export const Certification = mongoose.model("Certification", certificationSchema);
