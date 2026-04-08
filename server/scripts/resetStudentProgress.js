import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import { Attempt } from "../src/models/Attempt.js";
import { Credit } from "../src/models/Credit.js";
import { Student } from "../src/models/Student.js";

const run = async () => {
  try {
    await connectDB();

    const [attemptDeleteResult, creditDeleteResult, studentUpdateResult] = await Promise.all([
      Attempt.deleteMany({}),
      Credit.deleteMany({}),
      Student.updateMany(
        {},
        {
          $set: {
            totalCredits: 0,
            assessmentCredits: 0,
            certificationCredits: 0,
            internshipCredits: 0
          }
        }
      )
    ]);

    console.log("Student progress reset complete.");
    console.log(`Attempts deleted: ${attemptDeleteResult.deletedCount || 0}`);
    console.log(`Credit records deleted: ${creditDeleteResult.deletedCount || 0}`);
    console.log(`Students reset: ${studentUpdateResult.modifiedCount || 0}`);
  } catch (error) {
    console.error("Failed to reset student progress:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

run();
