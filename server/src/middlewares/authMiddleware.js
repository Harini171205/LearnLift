import { StatusCodes } from "http-status-codes";
import { ROLES } from "../config/constants.js";
import { Student } from "../models/Student.js";
import { verifyAppToken } from "../utils/jwt.js";

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return res.status(StatusCodes.UNAUTHORIZED).json({
      success: false,
      message: "Missing JWT token"
    });
  }

  let decodedToken;
  try {
    decodedToken = verifyAppToken(token);
  } catch (error) {
    return res.status(StatusCodes.UNAUTHORIZED).json({
      success: false,
      message: error.message || "Invalid or expired JWT"
    });
  }

  const user = await Student.findById(decodedToken.sub);
  if (!user) {
    return res.status(StatusCodes.FORBIDDEN).json({
      success: false,
      message: "User not found for token"
    });
  }

  req.user = {
    id: user._id,
    email: user.email,
    role: user.role,
    name: user.name,
    firebaseUid: decodedToken.firebaseUid || null
  };

  next();
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(StatusCodes.FORBIDDEN).json({
      success: false,
      message: "You do not have access to this resource"
    });
  }
  next();
};

export { ROLES };
