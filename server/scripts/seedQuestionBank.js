import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import { Question } from "../src/models/Question.js";
import { Student } from "../src/models/Student.js";

dotenv.config();

const QUESTION_BANK = [
  {
    section: "programming",
    topic: "java",
    language: "java",
    category: "java",
    difficultyLevel: "easy",
    question: "What is the size of an int in Java?",
    options: ["8 bits", "16 bits", "32 bits", "64 bits"],
    correctAnswer: "32 bits"
  },
  {
    section: "programming",
    topic: "java",
    language: "java",
    category: "java",
    difficultyLevel: "medium",
    question: "Which keyword is used to inherit a class in Java?",
    options: ["extends", "implements", "inherits", "super"],
    correctAnswer: "extends"
  },
  {
    section: "programming",
    topic: "java",
    language: "java",
    category: "java",
    difficultyLevel: "medium",
    question: "Which Java collection does not allow duplicate elements?",
    options: ["List", "Queue", "Set", "ArrayList"],
    correctAnswer: "Set"
  },
  {
    section: "programming",
    topic: "python",
    language: "python",
    category: "python",
    difficultyLevel: "easy",
    question: "What is the output type of range(5) in Python 3?",
    options: ["list", "tuple", "range", "generator"],
    correctAnswer: "range"
  },
  {
    section: "programming",
    topic: "python",
    language: "python",
    category: "python",
    difficultyLevel: "medium",
    question: "Which keyword is used to define anonymous functions in Python?",
    options: ["func", "lambda", "anon", "def"],
    correctAnswer: "lambda"
  },
  {
    section: "programming",
    topic: "python",
    language: "python",
    category: "python",
    difficultyLevel: "hard",
    question: "What is the average time complexity of dictionary lookup in Python?",
    options: ["O(n)", "O(log n)", "O(1)", "O(n log n)"],
    correctAnswer: "O(1)"
  },
  {
    section: "programming",
    topic: "cpp",
    language: "cpp",
    category: "cpp",
    difficultyLevel: "easy",
    question: "Which operator is used to access a member through a pointer in C++?",
    options: [".", "::", "->", "*"],
    correctAnswer: "->"
  },
  {
    section: "programming",
    topic: "cpp",
    language: "cpp",
    category: "cpp",
    difficultyLevel: "medium",
    question: "Which feature allows one function name with multiple parameter lists in C++?",
    options: ["Overriding", "Overloading", "Abstraction", "Encapsulation"],
    correctAnswer: "Overloading"
  },
  {
    section: "programming",
    topic: "cpp",
    language: "cpp",
    category: "cpp",
    difficultyLevel: "hard",
    question: "Which C++ concept binds data and functions together?",
    options: ["Polymorphism", "Encapsulation", "Inheritance", "Recursion"],
    correctAnswer: "Encapsulation"
  },
  {
    section: "programming",
    topic: "javascript",
    language: "javascript",
    category: "javascript",
    difficultyLevel: "easy",
    question: "Which method converts JSON text to an object in JavaScript?",
    options: ["JSON.stringify", "JSON.parse", "JSON.toObject", "JSON.convert"],
    correctAnswer: "JSON.parse"
  },
  {
    section: "programming",
    topic: "javascript",
    language: "javascript",
    category: "javascript",
    difficultyLevel: "medium",
    question: "What is the result of typeof null in JavaScript?",
    options: ["null", "object", "undefined", "number"],
    correctAnswer: "object"
  },
  {
    section: "programming",
    topic: "javascript",
    language: "javascript",
    category: "javascript",
    difficultyLevel: "medium",
    question: "Which array method creates a new array with elements that pass a test?",
    options: ["map", "forEach", "filter", "reduce"],
    correctAnswer: "filter"
  },
  {
    section: "programming",
    topic: "sql",
    language: "sql",
    category: "core",
    difficultyLevel: "easy",
    question: "Which SQL statement is used to retrieve data from a table?",
    options: ["GET", "SELECT", "FETCH", "EXTRACT"],
    correctAnswer: "SELECT"
  },
  {
    section: "programming",
    topic: "sql",
    language: "sql",
    category: "core",
    difficultyLevel: "medium",
    question: "Which clause is used to filter grouped records in SQL?",
    options: ["WHERE", "GROUP BY", "HAVING", "ORDER BY"],
    correctAnswer: "HAVING"
  },
  {
    section: "programming",
    topic: "sql",
    language: "sql",
    category: "core",
    difficultyLevel: "hard",
    question: "Which normal form removes transitive dependency?",
    options: ["1NF", "2NF", "3NF", "BCNF"],
    correctAnswer: "3NF"
  },
  {
    section: "core_subject",
    topic: "operating systems",
    language: "operating_systems",
    category: "core",
    difficultyLevel: "easy",
    question: "Which scheduling algorithm can cause starvation?",
    options: ["Round Robin", "FCFS", "SJF", "FIFO"],
    correctAnswer: "SJF"
  },
  {
    section: "core_subject",
    topic: "operating systems",
    language: "operating_systems",
    category: "core",
    difficultyLevel: "medium",
    question: "A deadlock requires how many Coffman conditions?",
    options: ["2", "3", "4", "5"],
    correctAnswer: "4"
  },
  {
    section: "core_subject",
    topic: "operating systems",
    language: "operating_systems",
    category: "core",
    difficultyLevel: "hard",
    question: "Which page replacement algorithm can exhibit Belady's anomaly?",
    options: ["LRU", "FIFO", "Optimal", "LFU"],
    correctAnswer: "FIFO"
  },
  {
    section: "core_subject",
    topic: "computer networks",
    language: "computer_networks",
    category: "core",
    difficultyLevel: "easy",
    question: "Which OSI layer is responsible for routing?",
    options: ["Data Link", "Network", "Transport", "Session"],
    correctAnswer: "Network"
  },
  {
    section: "core_subject",
    topic: "computer networks",
    language: "computer_networks",
    category: "core",
    difficultyLevel: "medium",
    question: "Which protocol is connection-oriented?",
    options: ["UDP", "ICMP", "TCP", "ARP"],
    correctAnswer: "TCP"
  },
  {
    section: "core_subject",
    topic: "computer networks",
    language: "computer_networks",
    category: "core",
    difficultyLevel: "hard",
    question: "Default HTTPS port number is:",
    options: ["21", "80", "443", "8080"],
    correctAnswer: "443"
  },
  {
    section: "core_subject",
    topic: "dbms",
    language: "dbms",
    category: "core",
    difficultyLevel: "easy",
    question: "Which key uniquely identifies a row in a table?",
    options: ["Foreign Key", "Composite Key", "Primary Key", "Candidate Key"],
    correctAnswer: "Primary Key"
  },
  {
    section: "core_subject",
    topic: "dbms",
    language: "dbms",
    category: "core",
    difficultyLevel: "medium",
    question: "Which SQL join returns matching rows from both tables only?",
    options: ["LEFT JOIN", "RIGHT JOIN", "FULL JOIN", "INNER JOIN"],
    correctAnswer: "INNER JOIN"
  },
  {
    section: "core_subject",
    topic: "dbms",
    language: "dbms",
    category: "core",
    difficultyLevel: "hard",
    question: "In ACID, what does I stand for?",
    options: ["Integrity", "Isolation", "Indexing", "Iteration"],
    correctAnswer: "Isolation"
  },
  {
    section: "aptitude",
    topic: "quantitative aptitude",
    language: "generic",
    category: "aptitude",
    difficultyLevel: "easy",
    question: "If a train runs 60 km in 1 hour, its speed is:",
    options: ["30 km/h", "45 km/h", "60 km/h", "90 km/h"],
    correctAnswer: "60 km/h"
  },
  {
    section: "aptitude",
    topic: "quantitative aptitude",
    language: "generic",
    category: "aptitude",
    difficultyLevel: "medium",
    question: "Simple interest on Rs 1000 at 10% for 2 years is:",
    options: ["Rs 100", "Rs 150", "Rs 200", "Rs 250"],
    correctAnswer: "Rs 200"
  },
  {
    section: "aptitude",
    topic: "quantitative aptitude",
    language: "generic",
    category: "aptitude",
    difficultyLevel: "hard",
    question: "A number increased by 20% and then decreased by 20% results in:",
    options: ["No change", "4% increase", "4% decrease", "8% decrease"],
    correctAnswer: "4% decrease"
  },
  {
    section: "aptitude",
    topic: "logical reasoning",
    language: "generic",
    category: "aptitude",
    difficultyLevel: "easy",
    question: "Find the odd one out: 2, 3, 5, 7, 9, 11",
    options: ["2", "5", "9", "11"],
    correctAnswer: "9"
  },
  {
    section: "aptitude",
    topic: "logical reasoning",
    language: "generic",
    category: "aptitude",
    difficultyLevel: "medium",
    question: "If A is taller than B and B is taller than C, who is tallest?",
    options: ["B", "C", "A", "Cannot determine"],
    correctAnswer: "A"
  },
  {
    section: "aptitude",
    topic: "logical reasoning",
    language: "generic",
    category: "aptitude",
    difficultyLevel: "hard",
    question: "Series: 2, 6, 12, 20, 30, ?",
    options: ["36", "40", "42", "44"],
    correctAnswer: "42"
  },
  {
    section: "aptitude",
    topic: "verbal aptitude",
    language: "generic",
    category: "aptitude",
    difficultyLevel: "easy",
    question: "Choose the synonym of 'Rapid'.",
    options: ["Slow", "Quick", "Late", "Calm"],
    correctAnswer: "Quick"
  },
  {
    section: "aptitude",
    topic: "verbal aptitude",
    language: "generic",
    category: "aptitude",
    difficultyLevel: "medium",
    question: "Fill in the blank: She has been working here ___ 2021.",
    options: ["for", "since", "from", "by"],
    correctAnswer: "since"
  },
  {
    section: "aptitude",
    topic: "verbal aptitude",
    language: "generic",
    category: "aptitude",
    difficultyLevel: "hard",
    question: "Identify the sentence with correct grammar.",
    options: [
      "Neither of the students have submitted.",
      "Each of the books are useful.",
      "Either Ram or his friends is coming.",
      "The team is winning today."
    ],
    correctAnswer: "The team is winning today."
  },
  {
    section: "web",
    topic: "html css",
    language: "generic",
    category: "web",
    difficultyLevel: "easy",
    question: "Which HTML tag is used to create a hyperlink?",
    options: ["<a>", "<link>", "<href>", "<url>"],
    correctAnswer: "<a>"
  },
  {
    section: "web",
    topic: "html css",
    language: "generic",
    category: "web",
    difficultyLevel: "medium",
    question: "Which CSS property controls the text size?",
    options: ["font-style", "text-size", "font-size", "size"],
    correctAnswer: "font-size"
  },
  {
    section: "web",
    topic: "react",
    language: "javascript",
    category: "javascript",
    difficultyLevel: "medium",
    question: "Which React hook is used for state management in function components?",
    options: ["useRef", "useEffect", "useState", "useMemo"],
    correctAnswer: "useState"
  },
  {
    section: "web",
    topic: "node js",
    language: "javascript",
    category: "javascript",
    difficultyLevel: "medium",
    question: "Which method is used in Express to parse JSON bodies?",
    options: ["express.bodyParser()", "express.json()", "app.parseJson()", "json.parse()"],
    correctAnswer: "express.json()"
  },
  {
    section: "web",
    topic: "full stack",
    language: "javascript",
    category: "web",
    difficultyLevel: "hard",
    question: "In REST APIs, which HTTP method is typically used for partial updates?",
    options: ["PUT", "PATCH", "POST", "GET"],
    correctAnswer: "PATCH"
  }
];

const getFacultyUser = async () => {
  const existingFaculty = await Student.findOne({ role: "faculty" }).select("_id");
  if (existingFaculty) return existingFaculty;

  return Student.create({
    name: "Question Bank Seeder",
    email: "seed.faculty@learnlift.local",
    role: "faculty",
    department: "CSE",
    year: 3
  });
};

const run = async () => {
  await connectDB();

  const faculty = await getFacultyUser();
  const now = new Date();

  const operations = QUESTION_BANK.map((item) => ({
    updateOne: {
      filter: {
        question: item.question,
        section: item.section,
        topic: item.topic,
        language: item.language
      },
      update: {
        $set: {
          ...item,
          questionType: "mcq",
          createdBy: faculty._id,
          updatedAt: now
        },
        $setOnInsert: {
          createdAt: now
        }
      },
      upsert: true
    }
  }));

  const result = await Question.bulkWrite(operations, { ordered: false });
  const inserted = result.upsertedCount || 0;
  const updated = result.modifiedCount || 0;
  console.log(`Question bank seed completed. Inserted: ${inserted}, Updated: ${updated}, Total template size: ${QUESTION_BANK.length}`);

  await mongoose.connection.close();
};

run().catch(async (error) => {
  console.error("Question bank seed failed:", error.message);
  await mongoose.connection.close();
  process.exit(1);
});
