import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { ApiError } from "../utils/ApiError.js";

const validateValue = (rule, value, fieldPath) => {
  const errors = [];
  const valueType = Array.isArray(value) ? "array" : typeof value;

  if (rule.type && valueType !== rule.type) {
    errors.push({ field: fieldPath, message: `Expected type ${rule.type}` });
    return errors;
  }

  if (rule.type === "string") {
    if (rule.minLength && value.length < rule.minLength) {
      errors.push({ field: fieldPath, message: `Minimum length is ${rule.minLength}` });
    }
    if (rule.maxLength && value.length > rule.maxLength) {
      errors.push({ field: fieldPath, message: `Maximum length is ${rule.maxLength}` });
    }
  }

  if (rule.type === "number") {
    if (rule.min !== undefined && value < rule.min) {
      errors.push({ field: fieldPath, message: `Minimum value is ${rule.min}` });
    }
    if (rule.max !== undefined && value > rule.max) {
      errors.push({ field: fieldPath, message: `Maximum value is ${rule.max}` });
    }
  }

  if (rule.enum && !rule.enum.includes(value)) {
    errors.push({ field: fieldPath, message: `Value must be one of: ${rule.enum.join(", ")}` });
  }

  if (rule.isObjectId && !mongoose.Types.ObjectId.isValid(String(value))) {
    errors.push({ field: fieldPath, message: "Invalid ObjectId format" });
  }

  if (rule.type === "array") {
    if (rule.minItems !== undefined && value.length < rule.minItems) {
      errors.push({ field: fieldPath, message: `Minimum array items is ${rule.minItems}` });
    }

    if (rule.itemType) {
      value.forEach((item, index) => {
        const itemType = Array.isArray(item) ? "array" : typeof item;
        if (itemType !== rule.itemType) {
          errors.push({ field: `${fieldPath}[${index}]`, message: `Expected item type ${rule.itemType}` });
        }
      });
    }
  }

  return errors;
};

const validateSection = (source = {}, rules = []) => {
  const errors = [];

  rules.forEach((rule) => {
    const value = source[rule.field];

    if (rule.required && (value === undefined || value === null || value === "")) {
      errors.push({ field: rule.field, message: rule.message || "This field is required" });
      return;
    }

    if (value === undefined || value === null) {
      return;
    }

    errors.push(...validateValue(rule, value, rule.field));
  });

  return errors;
};

export const validateRequest = ({ body = [], query = [], params = [] } = {}) => (req, res, next) => {
  const errors = [
    ...validateSection(req.body, body),
    ...validateSection(req.query, query),
    ...validateSection(req.params, params)
  ];

  if (errors.length) {
    return next(
      new ApiError(StatusCodes.BAD_REQUEST, "Validation failed", {
        code: "VALIDATION_ERROR",
        errors
      })
    );
  }

  next();
};
