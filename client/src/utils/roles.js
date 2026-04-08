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

export const ROLE_LABELS = {
  [ROLES.STUDENT]: "Student",
  [ROLES.FACULTY]: "Faculty",
  [ROLES.CREDITS_TEAM]: "Credits Team"
};
