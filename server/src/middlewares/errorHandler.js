import { StatusCodes } from "http-status-codes";
import { errorResponse } from "../utils/apiResponse.js";

export const notFoundHandler = (req, res) => {
  res
    .status(StatusCodes.NOT_FOUND)
    .json(errorResponse({ message: `Route not found: ${req.originalUrl}`, code: "ROUTE_NOT_FOUND" }));
};

export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;

  res.status(statusCode).json(
    errorResponse({
      message: err.message || "Something went wrong",
      code: err.code || "INTERNAL_ERROR",
      errors: err.errors || null
    })
  );
};
