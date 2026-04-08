import mongoose from "mongoose";

const opportunitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["certification", "internship", "competition"],
      required: true
    },
    title: { type: String, required: true, trim: true },
    providerName: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    level: {
      type: String,
      enum: ["basic", "advanced"],
      default: "basic"
    },
    duration: { type: String, default: "", trim: true },
    registrationUrl: { type: String, default: "", trim: true },
    defaultCreditPoints: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true }
  },
  { timestamps: true }
);

export const Opportunity = mongoose.model("Opportunity", opportunitySchema);