import prisma from "../prisma/client";

export const backupRepository = {
  async create(data: {
    backupId: string;
    type: string;
    status: string;
    filePath: string;
    fileName: string;
    fileSize: number;
    checksum: string;
    createdBy: number;
    recordCount: number;
    notes?: string;
  }) {
    return prisma.backup.create({ data });
  },

  async updateStatus(
    id: number,
    status: string,
    data?: {
      completedAt?: Date;
      errorMessage?: string;
      fileSize?: number;
      checksum?: string;
      recordCount?: number;
    }
  ) {
    return prisma.backup.update({
      where: { id },
      data: { status, ...data },
    });
  },

  async findById(id: number) {
    return prisma.backup.findUnique({ where: { id } });
  },

  async findByBackupId(backupId: string) {
    return prisma.backup.findUnique({ where: { backupId } });
  },

  async findAll(options?: { page?: number; limit?: number }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const skip = (page - 1) * limit;

    const [backups, total] = await Promise.all([
      prisma.backup.findMany({
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          creator: {
            select: { id: true, fullName: true, username: true },
          },
        },
      }),
      prisma.backup.count(),
    ]);

    return {
      backups,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  },

  async findCompleted() {
    return prisma.backup.findMany({
      where: { status: "COMPLETED" },
      orderBy: { createdAt: "desc" },
    });
  },

  async delete(id: number) {
    return prisma.backup.delete({ where: { id } });
  },

  async count() {
    return prisma.backup.count();
  },

  async countCompleted() {
    return prisma.backup.count({ where: { status: "COMPLETED" } });
  },

  async logEvent(data: {
    backupId?: number;
    action: string;
    userId: number;
    result?: string;
    details?: string;
  }) {
    return prisma.backupLog.create({ data });
  },

  async getLogs(options?: { page?: number; limit?: number; backupId?: number }) {
    const page = options?.page || 1;
    const limit = options?.limit || 50;
    const skip = (page - 1) * limit;
    const where = options?.backupId ? { backupId: options.backupId } : {};

    return prisma.backupLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        user: {
          select: { id: true, fullName: true, username: true },
        },
      },
    });
  },
};
