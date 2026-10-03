import prisma from "../prisma/client";
import { Prisma } from "@prisma/client";
import { lockNumbering, nextNumber, NUMBERING_LOCKS } from "../utils/numbering";
import {
  CreateRepairOrderInput,
  UpdateRepairOrderInput,
  RepairOrderFilters,
  KanbanFilters,
} from "../types";

const repairOrderSelect = {
  id: true,
  orderNumber: true,
  customerId: true,
  printerId: true,
  status: true,
  receivedAt: true,
  createdBy: true,
  customerProblem: true,
  technicianNotes: true,
  diagnosis: true,
  partsReplaced: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  customer: {
    select: {
      id: true,
      fullName: true,
      phone: true,
    },
  },
  printer: {
    select: {
      id: true,
      brand: true,
      model: true,
      serialNumber: true,
      printerType: true,
      color: true,
    },
  },
  createdByUser: {
    select: {
      id: true,
      fullName: true,
      username: true,
    },
  },
} satisfies Prisma.RepairOrderSelect;

const repairOrderListSelect = {
  id: true,
  orderNumber: true,
  status: true,
  receivedAt: true,
  customer: {
    select: {
      id: true,
      fullName: true,
      phone: true,
    },
  },
  printer: {
    select: {
      id: true,
      brand: true,
      model: true,
    },
  },
  createdByUser: {
    select: {
      id: true,
      fullName: true,
    },
  },
} satisfies Prisma.RepairOrderSelect;

export const repairOrderRepository = {
  async findAll(filters: RepairOrderFilters) {
    const {
      q,
      status,
      brand,
      dateFrom,
      dateTo,
      page = 1,
      limit = 10,
      sortBy = "receivedAt",
      sortOrder = "desc",
    } = filters;

    const safePage = Math.max(page, 1);
    const safeLimit = Math.min(Math.max(limit, 1), 100);

    const where: Prisma.RepairOrderWhereInput = {};

    const andConditions: Prisma.RepairOrderWhereInput[] = [];

    if (q) {
      andConditions.push({
        OR: [
          { orderNumber: { contains: q, mode: "insensitive" } },
          { customer: { fullName: { contains: q, mode: "insensitive" } } },
          { customer: { phone: { contains: q, mode: "insensitive" } } },
          { printer: { serialNumber: { contains: q, mode: "insensitive" } } },
          { printer: { brand: { contains: q, mode: "insensitive" } } },
        ],
      });
    }

    if (status) {
      andConditions.push({ status });
    }

    if (brand) {
      andConditions.push({
        printer: { brand: { contains: brand, mode: "insensitive" } },
      });
    }

    if (dateFrom || dateTo) {
      const receivedAtFilter: Prisma.DateTimeFilter = {};
      if (dateFrom) receivedAtFilter.gte = new Date(dateFrom);
      if (dateTo) receivedAtFilter.lte = new Date(dateTo);
      andConditions.push({ receivedAt: receivedAtFilter });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    let orderBy: Prisma.RepairOrderOrderByWithRelationInput;
    switch (sortBy) {
      case "orderNumber":
        orderBy = { orderNumber: sortOrder };
        break;
      case "customerName":
        orderBy = { customer: { fullName: sortOrder } };
        break;
      default:
        orderBy = { receivedAt: sortOrder };
    }

    const [orders, total] = await Promise.all([
      prisma.repairOrder.findMany({
        where,
        orderBy,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        select: repairOrderListSelect,
      }),
      prisma.repairOrder.count({ where }),
    ]);

    return {
      orders,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  },

  async findById(id: number) {
    return prisma.repairOrder.findUnique({
      where: { id },
      select: repairOrderSelect,
    });
  },

  async findByOrderNumber(orderNumber: string) {
    return prisma.repairOrder.findUnique({
      where: { orderNumber },
    });
  },

  // Number generation and insert share one locked transaction, so concurrent creates never collide
  async create(data: CreateRepairOrderInput & { createdBy: number }) {
    return prisma.$transaction(async (tx) => {
      await lockNumbering(tx, NUMBERING_LOCKS.repairOrder);

      const prefix = `PR-${new Date().getFullYear()}-`;
      const latest = await tx.repairOrder.findFirst({
        where: { orderNumber: { startsWith: prefix } },
        orderBy: { orderNumber: "desc" },
        select: { orderNumber: true },
      });

      return tx.repairOrder.create({
        data: {
          orderNumber: nextNumber(prefix, latest?.orderNumber),
          customerId: data.customerId,
          printerId: data.printerId,
          createdBy: data.createdBy,
          customerProblem: data.customerProblem ?? null,
          technicianNotes: data.technicianNotes ?? null,
          diagnosis: data.diagnosis ?? null,
          partsReplaced: data.partsReplaced ?? null,
          notes: data.notes ?? null,
        },
        select: repairOrderSelect,
      });
    });
  },

  async update(id: number, data: UpdateRepairOrderInput) {
    const updateData: Prisma.RepairOrderUpdateInput = {};

    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.customerProblem !== undefined) updateData.customerProblem = data.customerProblem;
    if (data.technicianNotes !== undefined) updateData.technicianNotes = data.technicianNotes;
    if (data.diagnosis !== undefined) updateData.diagnosis = data.diagnosis;
    if (data.partsReplaced !== undefined) updateData.partsReplaced = data.partsReplaced;

    return prisma.repairOrder.update({
      where: { id },
      data: updateData,
      select: repairOrderSelect,
    });
  },

  async findKanban(filters: KanbanFilters) {
    const { q, brand, status, dateFrom, dateTo, limit = 20, sortBy = "receivedAt", sortOrder = "desc" } = filters;
    const safeLimit = Math.min(Math.max(limit, 1), 200);

    const andConditions: Prisma.RepairOrderWhereInput[] = [
      { status: { not: "ARCHIVED" } },
    ];

    if (q) {
      andConditions.push({
        OR: [
          { orderNumber: { contains: q, mode: "insensitive" } },
          { customer: { fullName: { contains: q, mode: "insensitive" } } },
          { customer: { phone: { contains: q, mode: "insensitive" } } },
          { printer: { serialNumber: { contains: q, mode: "insensitive" } } },
          { printer: { brand: { contains: q, mode: "insensitive" } } },
        ],
      });
    }

    if (brand) {
      andConditions.push({
        printer: { brand: { contains: brand, mode: "insensitive" } },
      });
    }

    if (status) {
      andConditions.push({ status });
    }

    if (dateFrom || dateTo) {
      const receivedAtFilter: Prisma.DateTimeFilter = {};
      if (dateFrom) receivedAtFilter.gte = new Date(dateFrom);
      if (dateTo) receivedAtFilter.lte = new Date(dateTo);
      andConditions.push({ receivedAt: receivedAtFilter });
    }

    const where: Prisma.RepairOrderWhereInput = { AND: andConditions };

    let orderBy: Prisma.RepairOrderOrderByWithRelationInput;
    switch (sortBy) {
      case "orderNumber":
        orderBy = { orderNumber: sortOrder };
        break;
      case "customerName":
        orderBy = { customer: { fullName: sortOrder } };
        break;
      default:
        orderBy = { receivedAt: sortOrder };
    }

    const countRows = await prisma.repairOrder.groupBy({
      by: ["status"],
      where,
      _count: { id: true },
    });

    const statusCounts: Record<string, number> = {};
    for (const row of countRows) {
      statusCounts[row.status] = row._count.id;
    }

    const STATUSES = [
      "RECEIVED", "DIAGNOSIS", "WAITING_CUSTOMER_APPROVAL", "REPAIRING",
      "WAITING_FOR_PARTS", "TESTING", "RETURNED_FOR_REWORK",
      "READY_FOR_PICKUP", "DELIVERED", "CANCELLED",
    ];

    const columns: Record<string, { count: number; orders: any[]; hasMore: boolean }> = {};

    for (const st of STATUSES) {
      const count = statusCounts[st] || 0;
      const orders = await prisma.repairOrder.findMany({
        where: { ...where, status: st },
        orderBy,
        take: safeLimit,
        select: repairOrderListSelect,
      });
      columns[st] = {
        count,
        orders,
        hasMore: orders.length < count,
      };
    }

    return { columns };
  },

  async getStats() {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      total,
      received,
      diagnosing,
      waitingCustomerApproval,
      repairing,
      waitingForParts,
      testing,
      returnedForRework,
      readyForPickup,
      delivered,
      deliveredToday,
      cancelled,
      archived,
    ] = await Promise.all([
      prisma.repairOrder.count(),
      prisma.repairOrder.count({ where: { status: "RECEIVED" } }),
      prisma.repairOrder.count({ where: { status: "DIAGNOSIS" } }),
      prisma.repairOrder.count({ where: { status: "WAITING_CUSTOMER_APPROVAL" } }),
      prisma.repairOrder.count({ where: { status: "REPAIRING" } }),
      prisma.repairOrder.count({ where: { status: "WAITING_FOR_PARTS" } }),
      prisma.repairOrder.count({ where: { status: "TESTING" } }),
      prisma.repairOrder.count({ where: { status: "RETURNED_FOR_REWORK" } }),
      prisma.repairOrder.count({ where: { status: "READY_FOR_PICKUP" } }),
      prisma.repairOrder.count({ where: { status: "DELIVERED" } }),
      prisma.repairOrder.count({
        where: {
          status: "DELIVERED",
          updatedAt: { gte: startOfDay },
        },
      }),
      prisma.repairOrder.count({ where: { status: "CANCELLED" } }),
      prisma.repairOrder.count({ where: { status: "ARCHIVED" } }),
    ]);

    return {
      total,
      received,
      diagnosing,
      waitingCustomerApproval,
      repairing,
      waitingForParts,
      testing,
      returnedForRework,
      readyForPickup,
      delivered,
      deliveredToday,
      cancelled,
      archived,
    };
  },

  async delete(id: number) {
    return prisma.repairOrder.delete({
      where: { id },
    });
  },
};
