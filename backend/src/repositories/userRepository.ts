import prisma from "../prisma/client";
import { UpdateUserInput, UserFilters } from "../types";
import { Prisma } from "@prisma/client";

interface CreateUserData {
  fullName: string;
  username: string;
  passwordHash: string;
  role: string;
  mustChangePassword: boolean;
}

const userSelect = {
  id: true,
  fullName: true,
  username: true,
  role: true,
  isActive: true,
  mustChangePassword: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export const userRepository = {
  async findAll(filters: UserFilters = {}) {
    const { q, page = 1, limit = 10, sortBy = "createdAt", sortOrder = "desc" } = filters;

    const where: Prisma.UserWhereInput = {};

    if (q) {
      where.OR = [
        { fullName: { contains: q, mode: "insensitive" } },
        { username: { contains: q, mode: "insensitive" } },
      ];
    }

    const orderBy: Prisma.UserOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: userSelect,
      }),
      prisma.user.count({ where }),
    ]);

    return { users, total, page, limit, totalPages: Math.ceil(total / limit) };
  },

  async findById(id: number) {
    return prisma.user.findUnique({
      where: { id },
      select: userSelect,
    });
  },

  async findByUsername(username: string) {
    return prisma.user.findUnique({
      where: { username },
    });
  },

  async findByIdWithPassword(id: number) {
    return prisma.user.findUnique({
      where: { id },
    });
  },

  async findByUsernameWithPassword(username: string) {
    return prisma.user.findUnique({
      where: { username },
    });
  },

  async create(data: CreateUserData) {
    return prisma.user.create({
      data: {
        fullName: data.fullName,
        username: data.username,
        passwordHash: data.passwordHash,
        role: data.role,
        mustChangePassword: data.mustChangePassword,
      },
      select: userSelect,
    });
  },

  async update(id: number, data: UpdateUserInput & { passwordHash?: string; mustChangePassword?: boolean }) {
    const updateData: Record<string, unknown> = {};

    if (data.fullName !== undefined) updateData.fullName = data.fullName;
    if (data.username !== undefined) updateData.username = data.username;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.passwordHash !== undefined) updateData.passwordHash = data.passwordHash;
    if (data.mustChangePassword !== undefined) updateData.mustChangePassword = data.mustChangePassword;

    return prisma.user.update({
      where: { id },
      data: updateData,
      select: userSelect,
    });
  },

  async countDependencies(id: number) {
    const [repairOrders, invoices, backups, backupLogs] = await Promise.all([
      prisma.repairOrder.count({ where: { createdBy: id } }),
      prisma.invoice.count({ where: { createdBy: id } }),
      prisma.backup.count({ where: { createdBy: id } }),
      prisma.backupLog.count({ where: { userId: id } }),
    ]);
    return { repairOrders, invoices, backups, backupLogs };
  },

  async delete(id: number) {
    return prisma.user.delete({
      where: { id },
    });
  },
};
