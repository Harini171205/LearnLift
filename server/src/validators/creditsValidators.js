export const reviewSubmissionSchema = {
  body: [
    {
      field: "submissionType",
      required: true,
      type: "string",
      enum: ["certification", "internship", "competition", "project"]
    },
    { field: "submissionId", required: true, isObjectId: true }
  ]
};

export const opportunitySchema = {
  body: [
    { field: "type", required: true, type: "string", enum: ["certification", "internship", "competition"] },
    { field: "title", required: true, type: "string", minLength: 2 },
    { field: "providerName", required: true, type: "string", minLength: 2 },
    { field: "description", type: "string", minLength: 2 },
    { field: "level", type: "string", enum: ["basic", "advanced"] },
    { field: "duration", type: "string", minLength: 2 },
    { field: "registrationUrl", type: "string", minLength: 5 },
    { field: "defaultCreditPoints", type: "number", min: 0 }
    ,{ field: "expiresAt", type: "string", minLength: 8 }
  ]
};

export const updateOpportunitySchema = {
  body: [
    { field: "title", type: "string", minLength: 2 },
    { field: "providerName", type: "string", minLength: 2 },
    { field: "description", type: "string", minLength: 2 },
    { field: "level", type: "string", enum: ["basic", "advanced"] },
    { field: "duration", type: "string", minLength: 2 },
    { field: "registrationUrl", type: "string", minLength: 5 },
    { field: "defaultCreditPoints", type: "number", min: 0 },
    { field: "expiresAt", type: "string", minLength: 8 },
    { field: "isActive", type: "boolean" }
  ],
  params: [{ field: "opportunityId", required: true, isObjectId: true }]
};
