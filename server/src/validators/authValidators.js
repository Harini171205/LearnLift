import { ROLES } from "../config/constants.js";

export const createSessionSchema = {
  body: [
    {
      field: "role",
      required: true,
      type: "string",
      enum: [ROLES.STUDENT, ROLES.FACULTY, ROLES.CREDITS_TEAM]
    }
  ]
};
