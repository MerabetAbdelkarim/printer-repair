import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { JwtPayload, AuthenticatedRequest, Role } from "../types";
import { UnauthorizedError, ForbiddenError } from "../utils/errors";
import { userRepository } from "../repositories";

const PASSWORD_CHANGE_ALLOWED = ["/api/auth/me", "/api/auth/change-password"];

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new UnauthorizedError("No token provided"));
  }

  const token = authHeader.split(" ")[1];

  let decoded: JwtPayload;
  try {
    decoded = jwt.verify(token, config.jwtSecret) as JwtPayload;
  } catch {
    return next(new UnauthorizedError("Invalid or expired token"));
  }

  try {
    // Re-check the account on every request so disabling or deleting a user takes effect immediately
    const user = await userRepository.findById(decoded.userId);
    if (!user || !user.isActive) {
      return next(new UnauthorizedError("Account is disabled or no longer exists"));
    }

    req.user = {
      userId: user.id,
      role: user.role as Role,
      username: user.username,
      mustChangePassword: user.mustChangePassword,
    };

    // A temporary password only grants access to the password-change endpoint
    const path = req.baseUrl + req.path;
    if (user.mustChangePassword && !PASSWORD_CHANGE_ALLOWED.includes(path)) {
      return next(new ForbiddenError("You must change your password before continuing", { code: "PASSWORD_CHANGE_REQUIRED" }));
    }

    next();
  } catch (error) {
    next(error);
  }
}

export function authorize(...allowedRoles: Role[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError("Not authenticated");
    }

    if (!allowedRoles.includes(req.user.role as Role)) {
      throw new ForbiddenError("You do not have permission to perform this action");
    }

    next();
  };
}
