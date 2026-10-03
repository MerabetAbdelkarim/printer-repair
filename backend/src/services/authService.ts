import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { userRepository } from "../repositories";
import { JwtPayload, LoginInput } from "../types";
import { UnauthorizedError, BadRequestError } from "../utils/errors";

const SALT_ROUNDS = 12;

export const authService = {
  async login(input: LoginInput) {
    const user = await userRepository.findByUsernameWithPassword(input.username);

    if (!user) {
      throw new UnauthorizedError("Invalid username or password");
    }

    if (!user.isActive) {
      throw new UnauthorizedError("Account is disabled");
    }

    const isValidPassword = await bcrypt.compare(input.password, user.passwordHash);

    if (!isValidPassword) {
      throw new UnauthorizedError("Invalid username or password");
    }

    const payload: JwtPayload = {
      userId: user.id,
      role: user.role as JwtPayload["role"],
      username: user.username,
    };

    const token = jwt.sign(
      payload,
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn } as jwt.SignOptions
    );

    return {
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
        mustChangePassword: user.mustChangePassword,
      },
    };
  },

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const user = await userRepository.findByIdWithPassword(userId);

    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);

    if (!isValidPassword) {
      throw new BadRequestError("Current password is incorrect");
    }

    if (await bcrypt.compare(newPassword, user.passwordHash)) {
      throw new BadRequestError("The new password must be different from the current one");
    }

    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await userRepository.update(userId, { passwordHash, mustChangePassword: false });
  },

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  },
};
