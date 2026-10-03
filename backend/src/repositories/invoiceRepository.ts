import prisma from "../prisma/client";
import { InvoiceFilters } from "../types";
import { Prisma } from "@prisma/client";
import { lockNumbering, nextNumber, NUMBERING_LOCKS } from "../utils/numbering";

type InvoiceItemData = {
  description: string;
  quantity: number;
  unitPrice: Prisma.Decimal.Value;
  total: Prisma.Decimal.Value;
  repairOrderId?: number;
};

export const invoiceRepository = {
  async findAll(filters: InvoiceFilters) {
    const { q, status, customerId, page = 1, limit = 10, sortBy = "issueDate", sortOrder = "desc" } = filters;
    const where: Prisma.InvoiceWhereInput = {};
    if (status) where.status = status;
    if (customerId) where.customerId = customerId;
    if (q) {
      where.OR = [
        { invoiceNumber: { contains: q, mode: "insensitive" } },
        { customer: { fullName: { contains: q, mode: "insensitive" } } },
      ];
    }
    const orderBy: Prisma.InvoiceOrderByWithRelationInput = { [sortBy]: sortOrder };
    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          customer: { select: { id: true, fullName: true, phone: true, isInstitution: true, taxId: true } },
          creator: { select: { id: true, fullName: true, username: true } },
          items: true,
        },
      }),
      prisma.invoice.count({ where }),
    ]);
    return { invoices, total, page, limit, totalPages: Math.ceil(total / limit) };
  },

  async findById(id: number) {
    return prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: true,
        creator: { select: { id: true, fullName: true, username: true } },
        items: true,
      },
    });
  },

  async create(data: {
    customerId: number;
    dueDate?: Date;
    taxRate: Prisma.Decimal.Value;
    discount: Prisma.Decimal.Value;
    notes?: string;
    terms?: string;
    createdBy: number;
    items: InvoiceItemData[];
    subtotal: Prisma.Decimal.Value;
    taxAmount: Prisma.Decimal.Value;
    total: Prisma.Decimal.Value;
  }) {
    // Number generation and insert share one locked transaction, so concurrent creates never collide
    return prisma.$transaction(async (tx) => {
      await lockNumbering(tx, NUMBERING_LOCKS.invoice);

      const prefix = `INV-${new Date().getFullYear()}-`;
      const latest = await tx.invoice.findFirst({
        where: { invoiceNumber: { startsWith: prefix } },
        orderBy: { invoiceNumber: "desc" },
        select: { invoiceNumber: true },
      });

      return tx.invoice.create({
        data: {
          invoiceNumber: nextNumber(prefix, latest?.invoiceNumber),
          customerId: data.customerId,
          dueDate: data.dueDate ?? null,
          taxRate: data.taxRate,
          discount: data.discount,
          notes: data.notes ?? null,
          terms: data.terms ?? null,
          subtotal: data.subtotal,
          taxAmount: data.taxAmount,
          total: data.total,
          createdBy: data.createdBy,
          items: { create: data.items },
        },
        include: { customer: true, creator: { select: { id: true, fullName: true } }, items: true },
      });
    });
  },

  async update(
    id: number,
    data: Partial<{
      status: string;
      dueDate: Date | null;
      taxRate: Prisma.Decimal.Value;
      discount: Prisma.Decimal.Value;
      notes: string | null;
      terms: string | null;
      subtotal: Prisma.Decimal.Value;
      taxAmount: Prisma.Decimal.Value;
      total: Prisma.Decimal.Value;
    }>,
    items?: InvoiceItemData[]
  ) {
    // Nested write: replacing the items and updating totals happen atomically
    return prisma.invoice.update({
      where: { id },
      data: {
        ...data,
        ...(items ? { items: { deleteMany: {}, create: items } } : {}),
      },
      include: { customer: true, creator: { select: { id: true, fullName: true } }, items: true },
    });
  },

  async delete(id: number) {
    return prisma.invoice.delete({ where: { id } });
  },
};
