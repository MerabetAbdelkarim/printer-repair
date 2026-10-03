import { Request } from "express";
import { BadRequestError } from "./errors";

// Strict: "12abc", "abc", "0" and "-1" are rejected (parseInt alone would turn "12abc" into 12 and "abc" into NaN)
export function parseIdParam(req: Request, name = "id"): number {
  const raw = String(req.params[name] ?? "");
  if (!/^[1-9]\d*$/.test(raw)) {
    throw new BadRequestError(`Invalid ${name}`);
  }
  return Number(raw);
}
