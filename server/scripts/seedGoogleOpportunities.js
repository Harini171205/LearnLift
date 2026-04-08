import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import { Opportunity } from "../src/models/Opportunity.js";
import { Student } from "../src/models/Student.js";

dotenv.config();

const GOOGLE_ENGINEERING_OPPORTUNITIES = [
  {
    type: "certification",
    title: "Google Cloud Digital Leader",
    providerName: "Google Cloud Skills Boost",
    description: "Foundational cloud certification track for engineering students.",
    level: "basic",
    registrationUrl: "https://www.cloudskillsboost.google/",
    defaultCreditPoints: 30,
    isActive: true
  },
  {
    type: "certification",
    title: "Associate Cloud Engineer Learning Path",
    providerName: "Google Cloud Skills Boost",
    description: "Role-based learning path for cloud engineering basics and deployment workflows.",
    level: "advanced",
    registrationUrl: "https://www.cloudskillsboost.google/paths",
    defaultCreditPoints: 50,
    isActive: true
  },
  {
    type: "certification",
    title: "Google Cybersecurity Professional Certificate",
    providerName: "Google via Coursera",
    description: "Security fundamentals and SOC workflows for CS/IT students.",
    level: "advanced",
    registrationUrl: "https://www.coursera.org/professional-certificates/google-cybersecurity",
    defaultCreditPoints: 45,
    isActive: true
  },
  {
    type: "certification",
    title: "Google Data Analytics Professional Certificate",
    providerName: "Google via Coursera",
    description: "Data cleaning, analysis, and visualization pathway for engineering learners.",
    level: "basic",
    registrationUrl: "https://www.coursera.org/professional-certificates/google-data-analytics",
    defaultCreditPoints: 35,
    isActive: true
  },
  {
    type: "internship",
    title: "Google Summer Internship - Software Engineering",
    providerName: "Google Students",
    description: "Engineering internship opportunities for students in software development.",
    duration: "10-12 weeks",
    registrationUrl: "https://buildyourfuture.withgoogle.com/internships",
    defaultCreditPoints: 80,
    isActive: true
  },
  {
    type: "internship",
    title: "Google STEP Internship",
    providerName: "Google Students",
    description: "STEP internship for students early in their engineering degree.",
    duration: "10-12 weeks",
    registrationUrl: "https://buildyourfuture.withgoogle.com/programs/step",
    defaultCreditPoints: 80,
    isActive: true
  },
  {
    type: "internship",
    title: "Google Cloud Student Contributor Program",
    providerName: "Google Cloud",
    description: "Project-based cloud contribution and mentorship for student developers.",
    duration: "8-12 weeks",
    registrationUrl: "https://developers.google.com/community",
    defaultCreditPoints: 60,
    isActive: true
  }
];

const getCreditsOrFacultyUser = async () => {
  const existingUser = await Student.findOne({ role: { $in: ["credits_team", "faculty"] } }).select("_id role");
  if (existingUser) return existingUser;

  return Student.create({
    name: "Credits Seeder",
    email: "credits.seeder@learnlift.local",
    role: "credits_team",
    department: "CSE",
    year: 3
  });
};

const run = async () => {
  await connectDB();
  const creator = await getCreditsOrFacultyUser();
  const now = new Date();

  const ops = GOOGLE_ENGINEERING_OPPORTUNITIES.map((item) => ({
    updateOne: {
      filter: {
        type: item.type,
        title: item.title,
        providerName: item.providerName
      },
      update: {
        $set: {
          ...item,
          createdBy: creator._id,
          updatedAt: now
        },
        $setOnInsert: {
          createdAt: now
        }
      },
      upsert: true
    }
  }));

  const result = await Opportunity.bulkWrite(ops, { ordered: false });
  console.log(
    `Google opportunities seed completed. Inserted: ${result.upsertedCount || 0}, Updated: ${result.modifiedCount || 0}, Total template size: ${GOOGLE_ENGINEERING_OPPORTUNITIES.length}`
  );

  await mongoose.connection.close();
};

run().catch(async (error) => {
  console.error("Google opportunities seed failed:", error.message);
  await mongoose.connection.close();
  process.exit(1);
});
