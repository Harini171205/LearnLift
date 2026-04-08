import mongoose from "mongoose";

const internshipSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    opportunity: { type: mongoose.Schema.Types.ObjectId, ref: "Opportunity", required: true },
    internshipTitle: { type: String, required: true },
    companyName: { type: String, required: true },
    duration: { type: String, required: true },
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

export const Internship = mongoose.model("Internship", internshipSchema);
