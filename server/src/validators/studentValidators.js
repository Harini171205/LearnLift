export const selectSkillSchema = {
  body: [
    { field: "skillIds", required: true, type: "array", itemType: "string", minItems: 1 },
    { field: "careerInterests", type: "array", itemType: "string" }
  ]
};

export const submitAssessmentSchema = {
  body: [
    { field: "assessmentId", required: true, isObjectId: true },
    { field: "score", type: "number", min: 0, max: 100 },
    { field: "timeTakenInSeconds", required: true, type: "number", min: 1 },
    { field: "videoUrl", type: "string", minLength: 5 },
    { field: "video_url", type: "string", minLength: 5 }
  ]
};

export const submitCertificationSchema = {
  body: [
    { field: "opportunityId", required: true, isObjectId: true },
    { field: "proofFileUrl", required: true, type: "string", minLength: 5 }
  ]
};

export const submitInternshipSchema = {
  body: [
    { field: "opportunityId", required: true, isObjectId: true },
    { field: "proofFileUrl", required: true, type: "string", minLength: 5 }
  ]
};

export const submitCompetitionSchema = {
  body: [
    { field: "opportunityId", required: true, isObjectId: true },
    { field: "proofFileUrl", required: true, type: "string", minLength: 5 },
    { field: "achievementNote", type: "string", minLength: 2 }
  ]
};

export const submitProjectSchema = {
  body: [
    { field: "projectTitle", required: true, type: "string", minLength: 2 },
    { field: "skillType", required: true, type: "string", enum: ["web_development", "cloud_computing"] },
    { field: "githubRepoLink", required: true, type: "string", minLength: 5 },
    { field: "liveProjectLink", type: "string", minLength: 5 },
    { field: "screenshotProofUrl", type: "string", minLength: 5 }
  ]
};

export const runProgrammingCodeSchema = {
  body: [
    { field: "questionId", required: true, isObjectId: true },
    { field: "language", required: true, type: "string", enum: ["c", "cpp", "java", "python"] },
    { field: "sourceCode", required: true, type: "string", minLength: 1 }
  ]
};

export const analyzeProctoringSampleSchema = {
  body: [
    { field: "faceCount", required: true, type: "number", min: 0, max: 10 },
    { field: "identityConfidence", type: "number", min: 0, max: 1 },
    { field: "noFaceStreak", type: "number", min: 0, max: 50 },
    { field: "multiFaceStreak", type: "number", min: 0, max: 50 },
    { field: "identityLowStreak", type: "number", min: 0, max: 50 }
  ]
};

export const submitProgrammingCodeSchema = {
  body: [
    { field: "questionId", required: true, isObjectId: true },
    { field: "language", required: true, type: "string", enum: ["c", "cpp", "java", "python"] },
    { field: "sourceCode", required: true, type: "string", minLength: 1 }
  ]
};
