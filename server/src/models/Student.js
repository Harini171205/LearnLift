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
    registerNumber: { type: String, default: "", trim: true, uppercase: true },
    cgpa: { type: Number, default: 0, min: 0, max: 10 },
    attendance: { type: Number, default: 0, min: 0, max: 100 },
    careerInterests: [{ type: String }],
    selectedSkills: [{ type: mongoose.Schema.Types.ObjectId, ref: "Skill" }],
    totalCredits: { type: Number, default: 0 },
    assessmentCredits: { type: Number, default: 0 },
    certificationCredits: { type: Number, default: 0 },
    internshipCredits: { type: Number, default: 0 },
    loginProvider: { type: String, enum: ["google", "email"], default: "email" },
    lastLoginAt: { type: Date, default: null },
    isNewUser: { type: Boolean, default: true }
  },
  { timestamps: true }
);

studentSchema.index(
  { registerNumber: 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: { registerNumber: { $type: "string", $ne: "" } }
  }
);

export const Student = mongoose.model("Student", studentSchema);
