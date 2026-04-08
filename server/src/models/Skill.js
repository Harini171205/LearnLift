import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    url: { type: String, required: true },
    type: { type: String, enum: ["video", "practice", "study_material"], required: true }
  },
  { _id: false }
);

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    category: {
      type: String,
      enum: ["programming", "aptitude", "core", "web", "cloud", "core subjects", "development skills"],
      required: true
    },
    concepts: { type: String, default: "" },
    notes: { type: String, default: "" },
    resources: [resourceSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Student", default: null }
  },
  { timestamps: true }
);

export const Skill = mongoose.model("Skill", skillSchema);
