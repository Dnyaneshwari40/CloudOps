import mongoose from "mongoose";
import AppError from "../utils/AppError.js";

export function errorHandler(error, _request, response, _next) {
  if (error.type === "entity.parse.failed") {
    return response
      .status(400)
      .json({ success: false, message: "Malformed JSON request body." });
  }

  if (error.type === "entity.too.large") {
    return response
      .status(413)
      .json({ success: false, message: "Request body is too large." });
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(
      Object.entries(error.errors).map(([field, issue]) => [field, issue.message]),
    );
    return response
      .status(400)
      .json({ success: false, message: "Validation failed.", errors });
  }

  if (error instanceof mongoose.Error.CastError) {
    return response
      .status(400)
      .json({ success: false, message: "Invalid incident ID." });
  }

  const statusCode = error instanceof AppError ? error.statusCode : 500;
  const message =
    statusCode === 500 ? "An unexpected error occurred." : error.message;

  if (statusCode === 500) {
    console.error("Unhandled request error.", error);
  }

  return response.status(statusCode).json({
    success: false,
    message,
    ...(error instanceof AppError && error.details ? { errors: error.details } : {}),
  });
}
