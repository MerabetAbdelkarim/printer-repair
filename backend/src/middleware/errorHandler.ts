import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { config } from "../config";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details !== undefined && { data: err.details }),
    });
    return;
  }

  // Safety net: a unique constraint (phone, serial number, order number...) was violated
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    res.status(409).json({
      success: false,
      message: "A record with the same unique value already exists",
    });
    return;
  }

  // Safety net: a delete blocked by an onDelete: Restrict foreign key
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
    res.status(409).json({
      success: false,
      message: "This record is linked to other records and cannot be deleted",
    });
    return;
  }

  if (err instanceof ZodError) {
    const messages = err.errors.map((e) => e.message).join(", ");
    res.status(400).json({
      success: false,
      message: messages || "Validation error",
    });
    return;
  }

  console.error("Unhandled error:", err);

  res.status(500).json({
    success: false,
    message: config.nodeEnv === "production"
      ? "Internal server error"
      : err.message || "Internal server error",
  });
}
