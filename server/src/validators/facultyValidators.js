export const addQuestionSchema = {
  body: [
    { field: "question", required: true, type: "string", minLength: 5 },
    { field: "section", required: true, type: "string", enum: ["programming", "core_subject", "aptitude", "web", "cloud"] },
    { field: "topic", required: true, type: "string", minLength: 2 },
    { field: "language", type: "string", enum: ["generic", "c", "cpp", "java", "python", "javascript", "sql", "operating_systems", "computer_networks", "dbms"] },
    { field: "correctAnswer", required: true, type: "string", minLength: 1 },
    { field: "difficultyLevel", type: "string", enum: ["easy", "medium", "hard"] },
    { field: "level", type: "number", min: 1, max: 10 },
    {
      field: "category",
      required: true,
      type: "string",
      enum: ["aptitude", "core", "core subjects", "web", "java", "python", "cpp", "javascript", "programming", "cloud", "development skills"]
    },
    { field: "questionType", required: true, type: "string", enum: ["mcq", "programming"] },
    { field: "options", type: "array", itemType: "string" },
    { field: "inputFormat", type: "string" },
    { field: "outputFormat", type: "string" },
    { field: "constraints", type: "string" },
    { field: "openTestCases", type: "array" },
    { field: "hiddenTestCases", type: "array" }
  ]
};

export const updateQuestionSchema = {
  params: [{ field: "questionId", required: true, isObjectId: true }],
  body: [
    { field: "question", type: "string", minLength: 5 },
    { field: "section", type: "string", enum: ["programming", "core_subject", "aptitude", "web", "cloud"] },
    { field: "topic", type: "string", minLength: 2 },
    { field: "language", type: "string", enum: ["generic", "c", "cpp", "java", "python", "javascript", "sql", "operating_systems", "computer_networks", "dbms"] },
    { field: "correctAnswer", type: "string", minLength: 1 },
    { field: "difficultyLevel", type: "string", enum: ["easy", "medium", "hard"] },
    { field: "level", type: "number", min: 1, max: 10 },
    { field: "category", type: "string", enum: ["aptitude", "core", "core subjects", "web", "java", "python", "cpp", "javascript", "programming", "cloud", "development skills"] },
    { field: "questionType", type: "string", enum: ["mcq", "programming"] },
    { field: "options", type: "array", itemType: "string" },
    { field: "inputFormat", type: "string" },
    { field: "outputFormat", type: "string" },
    { field: "constraints", type: "string" },
    { field: "openTestCases", type: "array" },
    { field: "hiddenTestCases", type: "array" }
  ]
};

export const deleteQuestionSchema = {
  params: [{ field: "questionId", required: true, isObjectId: true }]
};

export const createAssessmentSchema = {
  body: [
    { field: "skill", required: true, isObjectId: true },
    { field: "title", required: true, type: "string", minLength: 3 },
    { field: "level", type: "number", min: 1, max: 10 },
    { field: "levels", type: "array", itemType: "string" },
    { field: "assessmentType", required: true, type: "string", enum: ["mcq", "programming"] },
    { field: "questions", type: "array", itemType: "string" },
    { field: "creditPoints", type: "number", min: 0 },
    { field: "passPercentage", type: "number", min: 50, max: 100 },
    { field: "questionCount", type: "number", min: 1, max: 20 },
    { field: "timeLimitMinutes", type: "number", min: 1, max: 180 },
    { field: "isActive", type: "boolean" }
  ]
};

export const updateAssessmentSchema = {
  params: [{ field: "assessmentId", required: true, isObjectId: true }],
  body: [
    { field: "title", type: "string", minLength: 3 },
    { field: "levels", type: "array", itemType: "string" },
    { field: "questions", type: "array", itemType: "string" },
    { field: "questionCount", type: "number", min: 1, max: 20 },
    { field: "creditPoints", type: "number", min: 0 },
    { field: "passPercentage", type: "number", min: 50, max: 100 },
    { field: "timeLimitMinutes", type: "number", min: 1, max: 180 },
    { field: "isActive", type: "boolean" }
  ]
};

export const createSkillSchema = {
  body: [
    { field: "name", required: true, type: "string", minLength: 2 },
    { field: "category", required: true, type: "string", enum: ["programming", "aptitude", "core", "web", "cloud", "core subjects", "development skills"] },
    { field: "concepts", type: "string" },
    { field: "notes", type: "string" },
    { field: "resources", type: "array" }
  ]
};

export const updateSkillSchema = {
  params: [{ field: "skillId", required: true, isObjectId: true }],
  body: [
    { field: "name", type: "string", minLength: 2 },
    { field: "category", type: "string", enum: ["programming", "aptitude", "core", "web", "cloud", "core subjects", "development skills"] },
    { field: "concepts", type: "string" },
    { field: "notes", type: "string" },
    { field: "resources", type: "array" }
  ]
};

export const deleteSkillSchema = {
  params: [{ field: "skillId", required: true, isObjectId: true }]
};

export const overrideAttemptSchema = {
  params: [{ field: "attemptId", required: true, isObjectId: true }],
  body: [
    { field: "score", type: "number", min: 0, max: 100 },
    { field: "reviewNote", type: "string", minLength: 2 }
  ]
};
