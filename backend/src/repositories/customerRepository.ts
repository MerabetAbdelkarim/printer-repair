import prisma from "../prisma/client";
import { CreateCustomerInput, UpdateCustomerInput, CustomerFilters } from "../types";
import { Prisma } from "@prisma/client";

const customerSelect = {
  id: true,
  fullName: true,
  phone: true,
  secondaryPhone: true,
  city: true,
  address: true,
  notes: true,
  isInstitution: true,
  taxId: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      printers: true,
      repairOrders: true,
    },
  },
} satisfies Prisma.CustomerSelect;

export const customerRepository = {
  async findAll(filters: CustomerFilters) {
    const { q, page = 1, limit = 10, sortBy = "createdAt", sortOrder = "desc" } = filters;

    const where: Prisma.CustomerWhereInput = {};

    if (q) {
      where.OR = [
        { fullName: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
      ];
    }

    const orderBy: Prisma.CustomerOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: customerSelect,
      }),
      prisma.customer.count({ where }),
    ]);

    return {
      customers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  },

  async findById(id: number) {
    return prisma.customer.findUnique({
      where: { id },
      select: customerSelect,
    });
  },

  async findByPhone(phone: string) {
    return prisma.customer.findUnique({
      where: { phone },
    });
  },

  async findByIdWithAllFields(id: number) {
    return prisma.customer.findUnique({
      where: { id },
    });
  },

  async create(data: CreateCustomerInput) {
    return prisma.customer.create({
      data: {
        fullName: data.fullName,
        phone: data.phone,
        secondaryPhone: data.secondaryPhone ?? null,
        city: data.city ?? null,
        address: data.address ?? null,
        notes: data.notes ?? null,
        isInstitution: data.isInstitution ?? false,
        taxId: data.taxId ?? null,
      },
      select: customerSelect,
    });
  },

  async update(id: number, data: UpdateCustomerInput) {
    const updateData: Prisma.CustomerUpdateInput = {};

    if (data.fullName !== undefined) updateData.fullName = data.fullName;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.secondaryPhone !== undefined) updateData.secondaryPhone = data.secondaryPhone;
    if (data.city !== undefined) updateData.city = data.city;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if ((data as any).isInstitution !== undefined) (updateData as any).isInstitution = (data as any).isInstitution;
    if ((data as any).taxId !== undefined) (updateData as any).taxId = (data as any).taxId;

    return prisma.customer.update({
      where: { id },
      data: updateData,
      select: customerSelect,
    });
  },

  async countDependencies(id: number) {
    const [repairOrders, invoices, printers] = await Promise.all([
      prisma.repairOrder.count({ where: { customerId: id } }),
      prisma.invoice.count({ where: { customerId: id } }),
      prisma.printer.count({ where: { customerId: id } }),
    ]);
    return { repairOrders, invoices, printers };
  },

  async delete(id: number) {
    return prisma.customer.delete({
      where: { id },
    });
  },

  async search(q: string, limit: number = 10) {
    return prisma.customer.findMany({
      where: {
        OR: [
          { fullName: { contains: q, mode: "insensitive" } },
          { phone: { contains: q, mode: "insensitive" } },
          { city: { contains: q, mode: "insensitive" } },
        ],
      },
      take: limit,
      select: customerSelect,
    });
  },
};
