import { userRepository } from "../repositories";
import { authService } from "./authService";
import { CreateUserInput, UpdateUserInput } from "../types";
import { ConflictError, NotFoundError, BadRequestError } from "../utils/errors";
import { generateTemporaryPassword } from "../utils/password";

export const userService = {
  async findAll(filters?: { q?: string; page?: number; limit?: number; sortBy?: string; sortOrder?: string }) {
    return userRepository.findAll(filters as any || {});
  },

  async findById(id: number) {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new NotFoundError("User not found");
    }
    return user;
  },

  async create(input: CreateUserInput) {
    const existingUser = await userRepository.findByUsername(input.username);
    if (existingUser) {
      throw new ConflictError("Username already exists");
    }

    const passwordHash = await authService.hashPassword(input.password);

    return userRepository.create({
      fullName: input.fullName,
      username: input.username,
      passwordHash,
      role: input.role as string,
      // The admin chose this password, so the user must replace it on first login
      mustChangePassword: true,
    });
  },

  async update(id: number, input: UpdateUserInput, requesterId?: number) {
    const existingUser = await userRepository.findById(id);
    if (!existingUser) {
      throw new NotFoundError("User not found");
    }

    if (input.isActive === false && id === requesterId) {
      throw new BadRequestError("You cannot disable your own account");
    }

    if (input.username) {
      const duplicateUser = await userRepository.findByUsername(input.username);
      if (duplicateUser && duplicateUser.id !== id) {
        throw new ConflictError("Username already exists");
      }
    }

    const updateData: UpdateUserInput & { passwordHash?: string; mustChangePassword?: boolean } = { ...input };

    if (input.password) {
      updateData.passwordHash = await authService.hashPassword(input.password);
      delete updateData.password;
      // A password set by someone else is only temporary
      if (id !== requesterId) updateData.mustChangePassword = true;
    }

    return userRepository.update(id, updateData);
  },

  // Any linked record (current or past) counts as history: such a user can only be disabled
  async getDependencies(id: number) {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    const counts = await userRepository.countDependencies(id);
    const total = counts.repairOrders + counts.invoices + counts.backups + counts.backupLogs;
    const isAdmin = user.role === "ADMIN";

    return {
      ...counts,
      total,
      isActive: user.isActive,
      isAdmin,
      canDelete: !isAdmin && total === 0,
    };
  },

  async delete(id: number) {
    const deps = await userService.getDependencies(id);

    if (deps.isAdmin) {
      throw new BadRequestError("Cannot delete an admin user");
    }

    if (deps.total > 0) {
      throw new ConflictError(
        "This user has work history and cannot be deleted. Disable the account instead.",
        { code: "HAS_HISTORY", ...deps }
      );
    }

    return userRepository.delete(id);
  },

  async toggleActive(id: number, requesterId?: number) {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    if (user.isActive && id === requesterId) {
      throw new BadRequestError("You cannot disable your own account");
    }

    return userRepository.update(id, { isActive: !user.isActive });
  },

  async resetPassword(id: number) {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    // A fresh random password, returned once so the admin can hand it over; the user must change it at next login
    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await authService.hashPassword(temporaryPassword);

    await userRepository.update(id, { passwordHash, mustChangePassword: true });
    return { temporaryPassword };
  },
};
