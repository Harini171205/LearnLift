import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import { ApiError } from "./ApiError.js";

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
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
