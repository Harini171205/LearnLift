import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import { ApiError } from "./ApiError.js";

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("JWT_SECRET is not configured. Using development fallback secret.");
      return "learnlift_dev_fallback_secret_change_me";
    }

    throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "JWT_SECRET is not configured", {
      code: "JWT_SECRET_MISSING"
    });
  }

  return process.env.JWT_SECRET;
};

export const signAppToken = (payload) =>
  jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });

export const verifyAppToken = (token) => {
  try {
    return jwt.verify(token, getJwtSecret());
  } catch (error) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Invalid or expired JWT", {
      code: "INVALID_JWT"
    });
  }
};
