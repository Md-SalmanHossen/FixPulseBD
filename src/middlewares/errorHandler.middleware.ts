// src/middlewares/errorHandler.ts
// The ONE place where errors become HTTP responses.
// Express 5 sends errors from async handlers here automatically.
// Phase 1 version: AppError, ZodError, broken JSON, unknown errors.
// (Prisma errors are added in Phase 3, JWT errors in Phase 4.)
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { env } from "../configs/env.config.js";
import { AppError } from "../utils/AppError.utils.js";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
   
  let statusCode = 500;
  let message = "Something went wrong on the server.";
  let details: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = "Validation failed.";
    details = err.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
  } else if (err instanceof SyntaxError && "body" in err) {
    statusCode = 400;
    message = "Invalid JSON in request body.";
  }

  if (statusCode === 500) console.error(err);

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(env.NODE_ENV === "development" && statusCode === 500 && err instanceof Error
      ? { stack: err.stack }
      : {}),
  });
  
}