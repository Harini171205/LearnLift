import mongoose from "mongoose";

const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, default: "" },
    output: { type: String, default: "" }
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    section: {
      type: String,
      enum: ["programming", "core_subject", "aptitude", "web", "cloud"],
      required: true
    },
    topic: { type: String, required: true },
    language: {
      type: String,
      enum: ["generic", "c", "cpp", "java", "python", "javascript", "sql", "operating_systems", "computer_networks", "dbms"],
      default: "generic"
    },
    options: [{ type: String }],
    correctAnswer: { type: String, required: true },
    difficultyLevel: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "easy"
    },
    level: {
      type: Number,
      min: 1,
      max: 10,
      default: 1
    },
    category: {
      type: String,
      enum: [
        "aptitude",
        "core",
        "core subjects",
        "web",
        "java",
        "python",
        "cpp",
        "javascript",
        "programming",
        "cloud",
        "development skills"
      ],
      required: true
    },
    questionType: {
      type: String,
      enum: ["mcq", "programming"],
      required: true,
      default: "mcq"
    },
    sampleTestCaseInput: { type: String },
    expectedOutput: { type: String },
    inputFormat: { type: String, default: "" },
    outputFormat: { type: String, default: "" },
    constraints: { type: String, default: "" },
    openTestCases: [testCaseSchema],
    hiddenTestCases: [testCaseSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true }
  },
  { timestamps: true }
);

export const Question = mongoose.model("Question", questionSchema);
