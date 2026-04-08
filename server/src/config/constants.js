export const ROLES = {
  STUDENT: "student",
  FACULTY: "faculty",
  CREDITS_TEAM: "credits_team"
};

export const ALLOWED_EMAIL_RULES = {
  [ROLES.STUDENT]: (email) => email.endsWith("@bitsathy.ac.in"),
  [ROLES.FACULTY]: (email) => email === "harinijagadeesh17@gmail.com",
  [ROLES.CREDITS_TEAM]: (email) => email === "nalinijagadeesh15@gmail.com"
};

export const CREDIT_RULES = {
  ASSESSMENT_LEVEL: {
    1: 10,
    2: 20,
    3: 30,
    4: 40,
    5: 50
  },
  CERTIFICATION: {
    BASIC: 40,
    ADVANCED: 60
  },
  INTERNSHIP_COMPLETION: 100,
  COMPETITION_COMPLETION: 50
};
