import { StatusCodes } from "http-status-codes";
import { ALLOWED_EMAIL_RULES } from "../config/constants.js";
import { verifyFirebaseIdToken } from "../config/firebaseAdmin.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { Student } from "../models/Student.js";
import { ApiError } from "../utils/ApiError.js";
import { successResponse } from "../utils/apiResponse.js";
import { signAppToken } from "../utils/jwt.js";

const normalizeRole = (role) => {
  if (!role) return "";
  return role.toLowerCase().replace(/\s+/g, "_");
};

export const createSession = asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization || "";
  const firebaseToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const role = normalizeRole(req.body.role);

  if (!firebaseToken) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Missing Firebase token", { code: "MISSING_FIREBASE_TOKEN" });
  }

  const decoded = await verifyFirebaseIdToken(firebaseToken);
  const email = (decoded.email || "").toLowerCase().trim();
  const name = decoded.name || "User";

  if (!email) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Firebase token does not contain an email", {
      code: "FIREBASE_EMAIL_MISSING"
    });
  }

  const rule = ALLOWED_EMAIL_RULES[role];
  if (!rule || !rule(email)) {
    throw new ApiError(StatusCodes.FORBIDDEN, "Email is not allowed for this role", {
      code: "ROLE_EMAIL_NOT_ALLOWED"
    });
  }

  let user = await Student.findOne({ email });
  if (!user) {
    user = await Student.create({
      name,
      email,
      role
    });
  } else {
    user.name = name;
    user.role = role;
    await user.save();
  }

  const token = signAppToken({
    sub: String(user._id),
    role: user.role,
    email: user.email,
    name: user.name,
    firebaseUid: decoded.uid
  });

  res.status(StatusCodes.OK).json(
    successResponse({
      message: "Session created",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    })
  );
});

export const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await Student.findById(req.user.id).populate("selectedSkills");

  res.status(StatusCodes.OK).json(successResponse({ data: profile }));
});
