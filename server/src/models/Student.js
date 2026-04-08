import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: {
      type: String,
      enum: ["student", "faculty", "credits_team"],
      required: true
    },
    department: { type: String, default: "CSE" },
    year: { type: Number, default: 3 },
    careerInterests: [{ type: String }],
    selectedSkills: [{ type: mongoose.Schema.Types.ObjectId, ref: "Skill" }],
    totalCredits: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export const Student = mongoose.model("Student", studentSchema);
