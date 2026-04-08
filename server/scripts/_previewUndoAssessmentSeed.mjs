import 'dotenv/config';
import { connectDB } from '../src/config/db.js';
import mongoose from 'mongoose';
import { Assessment } from '../src/models/Assessment.js';
import { Question } from '../src/models/Question.js';

await connectDB();

const autoQuestionDocs = await Question.find({ question: { $regex: /^\[AUTO\]/ } }).select('_id');
const autoQuestionIds = autoQuestionDocs.map((q) => q._id);

const autoQuestions = autoQuestionIds.length;
const linkedAssessments = await Assessment.countDocuments({ questions: { $in: autoQuestionIds } });
const titledAssessments = await Assessment.countDocuments({ title: { $regex: / (Programming|MCQ) Assessment$/ } });

console.log('Auto questions:', autoQuestions);
console.log('Assessments linked to auto questions:', linkedAssessments);
console.log('Assessments with seeded title pattern:', titledAssessments);

await mongoose.connection.close();
