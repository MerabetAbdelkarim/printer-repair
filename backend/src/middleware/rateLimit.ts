import { Request, Response } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { AuthenticatedRequest } from "../types";

// Counters live in memory: fine for a single API instance, reset on restart.
// Only failed attempts count (status >= 400), so normal logins are never throttled.

const WINDOW_MS = 15 * 60 * 1000;

function tooManyAttempts(_req: Request, res: Response) {
  res.status(429).json({
    success: false,
    message: "Too many failed attempts. Please wait 15 minutes and try again.",
    data: { code: "TOO_MANY_ATTEMPTS" },
  });
}

const common = {
  windowMs: WINDOW_MS,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  handler: tooManyAttempts,
};

// Guessing many accounts from one address
export const loginPerIpLimiter = rateLimit({
  ...common,
  limit: 20,
});

// Guessing one account's password. Keyed by username only, from any address: client IPs can be spoofed
// when the API is reached without going through every expected proxy, a username cannot.
// Trade-off: someone who knows a username can lock that account's logins for the window.
export const loginPerAccountLimiter = rateLimit({
  ...common,
  limit: 10,
  keyGenerator: (req) => `account:${String(req.body?.username ?? "").trim().toLowerCase()}`,
});

// Guessing the current password from a stolen session
export const changePasswordLimiter = rateLimit({
  ...common,
  limit: 5,
  keyGenerator: (req) => `user:${(req as AuthenticatedRequest).user?.userId ?? ipKeyGenerator(req.ip ?? "")}`,
});
