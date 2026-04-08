import { CREDIT_RULES } from "../config/constants.js";

export const getAssessmentCredits = (level, isEligibleForCredits) => {
  if (!isEligibleForCredits) return 0;
  return CREDIT_RULES.ASSESSMENT_LEVEL[level] || 0;
};

export const getCertificationCredits = (level) => {
  return level === "advanced"
    ? CREDIT_RULES.CERTIFICATION.ADVANCED
    : CREDIT_RULES.CERTIFICATION.BASIC;
};

export const getInternshipCredits = () => CREDIT_RULES.INTERNSHIP_COMPLETION;

export const getCompetitionCredits = (customPoints = 0) => {
  return Number(customPoints) || CREDIT_RULES.COMPETITION_COMPLETION;
};
