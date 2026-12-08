import prisma from "../prisma/client";
import { Prisma } from "@prisma/client";
import {
  CreatePrinterInput,
  UpdatePrinterInput,
  PrinterFilters,
} from "../types";

const printerSelect = {
  id: true,
  customerId: true,
  brand: true,
  model: true,
  serialNumber: true,
  printerType: true,
  color: true,
  createdAt: true,
  updatedAt: true,
  customer: {
    select: {
      id: true,
      fullName: true,
      phone: true,
    },
  },
  _count: {
    select: {
      repairOrders: true,
    },
  },
  repairOrders: {
    orderBy: { receivedAt: "desc" },
    take: 1,
    select: {
      receivedAt: true,
      status: true,
    },
  },
} satisfies Prisma.PrinterSelect;

export const printerRepository = {
  async findAll(filters: PrinterFilters) {
    const {
      q,
      brand,
      model,
      customerId,
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = filters;

    const where: Prisma.PrinterWhereInput = {};

    const andConditions: Prisma.PrinterWhereInput[] = [];

    if (q) {
      andConditions.push({
        OR: [
          { brand: { contains: q, mode: "insensitive" } },
          { model: { contains: q, mode: "insensitive" } },
          { serialNumber: { contains: q, mode: "insensitive" } },
          { customer: { fullName: { contains: q, mode: "insensitive" } } },
          {
            repairOrders: {
              some: {
                orderNumber: { contains: q, mode: "insensitive" },
              },
            },
          },
        ],
      });
    }

    if (brand) {
      andConditions.push({
        brand: { contains: brand, mode: "insensitive" },
      });
    }

    if (model) {
      andConditions.push({
        model: { contains: model, mode: "insensitive" },
      });
    }

    if (customerId) {
      andConditions.push({ customerId });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    let orderBy: Prisma.PrinterOrderByWithRelationInput;
    switch (sortBy) {
      case "brand":
        orderBy = { brand: sortOrder };
        break;
      case "model":
        orderBy = { model: sortOrder };
        break;
      case "lastRepair":
        orderBy = { repairOrders: { _count: sortOrder } };
        break;
      default:
        orderBy = { createdAt: sortOrder };
    }

    const [printers, total] = await Promise.all([
      prisma.printer.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: printerSelect,
      }),
      prisma.printer.count({ where }),
    ]);

    return {
      printers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  },

  async findById(id: number) {
    return prisma.printer.findUnique({
      where: { id },
      select: {
        ...printerSelect,
        repairOrders: {
          orderBy: { receivedAt: "desc" },
          select: {
            id: true,
            orderNumber: true,
            status: true,
            receivedAt: true,
            customerProblem: true,
            technicianNotes: true,
            diagnosis: true,
            partsReplaced: true,
            notes: true,
            createdAt: true,
            createdByUser: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        },
      },
    });
  },

  async findBySerial(serialNumber: string) {
    return prisma.printer.findUnique({
      where: { serialNumber },
      select: printerSelect,
    });
  },

  async findByRepairOrderNumber(orderNumber: string) {
    return prisma.printer.findFirst({
      where: {
        repairOrders: {
          some: {
            orderNumber,
          },
        },
      },
      select: printerSelect,
    });
  },

  async create(data: CreatePrinterInput) {
    return prisma.printer.create({
      data: {
        customerId: data.customerId,
        brand: data.brand,
        model: data.model,
        serialNumber: data.serialNumber ?? null,
        printerType: data.printerType ?? null,
        color: data.color ?? null,
      },
      select: printerSelect,
    });
  },

  async update(id: number, data: UpdatePrinterInput) {
    const updateData: Prisma.PrinterUpdateInput = {};

    if (data.brand !== undefined) updateData.brand = data.brand;
    if (data.model !== undefined) updateData.model = data.model;
    if (data.serialNumber !== undefined) updateData.serialNumber = data.serialNumber;
    if (data.printerType !== undefined) updateData.printerType = data.printerType;
    if (data.color !== undefined) updateData.color = data.color;

    return prisma.printer.update({
      where: { id },
      data: updateData,
      select: printerSelect,
    });
  },

  async countRepairOrders(id: number) {
    return prisma.repairOrder.count({ where: { printerId: id } });
  },

  async delete(id: number) {
    return prisma.printer.delete({
      where: { id },
    });
  },

  /** Brands and their models, most used first: suggestions when entering a new printer */
  async catalog() {
    const rows = await prisma.printer.groupBy({
      by: ["brand", "model"],
      _count: { _all: true },
    });
    const brands = new Map<string, { count: number; models: { model: string; count: number }[] }>();
    for (const row of rows) {
      const entry = brands.get(row.brand) ?? { count: 0, models: [] };
      entry.count += row._count._all;
      entry.models.push({ model: row.model, count: row._count._all });
      brands.set(row.brand, entry);
    }
    return [...brands.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .map(([brand, e]) => ({ brand, models: e.models.sort((a, b) => b.count - a.count).map((m) => m.model) }));
  },

  async search(q: string, limit: number = 10) {
    return prisma.printer.findMany({
      where: {
        OR: [
          { brand: { contains: q, mode: "insensitive" } },
          { model: { contains: q, mode: "insensitive" } },
          { serialNumber: { contains: q, mode: "insensitive" } },
          { customer: { fullName: { contains: q, mode: "insensitive" } } },
        ],
      },
      take: limit,
      select: printerSelect,
    });
  },
};
