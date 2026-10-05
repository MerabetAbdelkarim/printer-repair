import { invoiceRepository } from "../repositories/invoiceRepository";
import { customerRepository } from "../repositories/customerRepository";
import { CreateInvoiceInput, UpdateInvoiceInput, InvoiceFilters, InvoiceStatus } from "../types";
import { NotFoundError, BadRequestError, ConflictError } from "../utils/errors";
import { Prisma } from "@prisma/client";

type Amount = Prisma.Decimal.Value;

const round2 = (v: Prisma.Decimal) => v.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

function lineTotal(quantity: number, unitPrice: Amount) {
  return round2(new Prisma.Decimal(unitPrice).times(quantity));
}

// Exact decimal arithmetic: each line and the tax are rounded to cents, so stored totals match the printed invoice
function calcTotals(items: { quantity: number; unitPrice: Amount }[], taxRate: Amount, discount: Amount) {
  const subtotal = items.reduce((sum, i) => sum.plus(lineTotal(i.quantity, i.unitPrice)), new Prisma.Decimal(0));
  const taxAmount = round2(subtotal.times(taxRate).dividedBy(100));
  const total = Prisma.Decimal.max(0, subtotal.plus(taxAmount).minus(discount));
  return { subtotal, taxAmount, total };
}

// Keep in sync with INVOICE_STATUS_TRANSITIONS in frontend/src/types/index.ts
const VALID_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ["SENT", "CANCELLED"],
  SENT: ["PAID", "OVERDUE", "CANCELLED"],
  OVERDUE: ["PAID", "CANCELLED"],
  PAID: [],
  CANCELLED: [],
};

export const invoiceService = {
  async findAll(filters: InvoiceFilters) {
    return invoiceRepository.findAll(filters);
  },

  async findById(id: number) {
    const inv = await invoiceRepository.findById(id);
    if (!inv) throw new NotFoundError("Invoice not found");
    return inv;
  },

  async create(input: CreateInvoiceInput, userId: number) {
    const customer = await customerRepository.findById(input.customerId);
    if (!customer) throw new NotFoundError("Customer not found");

    if (!input.items || input.items.length === 0) throw new BadRequestError("At least one item is required");

    const taxRate = input.taxRate ?? 0;
    const discount = input.discount ?? 0;
    const { subtotal, taxAmount, total } = calcTotals(input.items, taxRate, discount);

    const items = input.items.map((it) => ({
      description: it.description,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      total: lineTotal(it.quantity, it.unitPrice),
      repairOrderId: it.repairOrderId ?? undefined,
    }));

    return invoiceRepository.create({
      customerId: input.customerId,
      dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
      taxRate,
      discount,
      notes: input.notes,
      terms: input.terms,
      createdBy: userId,
      items,
      subtotal,
      taxAmount,
      total,
    });
  },

  async update(id: number, input: UpdateInvoiceInput) {
    const inv = await invoiceRepository.findById(id);
    if (!inv) throw new NotFoundError("Invoice not found");

    if (input.status && input.status !== inv.status) {
      const allowed = VALID_TRANSITIONS[inv.status] ?? [];
      if (!allowed.includes(input.status)) {
        throw new BadRequestError(`Invalid status transition: ${inv.status} -> ${input.status}`);
      }
    }

    // Amounts of an issued invoice are final; only drafts can change items, tax or discount
    const changesAmounts = input.items !== undefined || input.taxRate !== undefined || input.discount !== undefined;
    if (changesAmounts && inv.status !== InvoiceStatus.DRAFT) {
      throw new ConflictError("Only draft invoices can have their items, tax or discount changed.");
    }

    // If items are updated, recalc totals
    let totals: ReturnType<typeof calcTotals> | undefined;
    let newItems: { description: string; quantity: number; unitPrice: Amount; total: Amount; repairOrderId?: number }[] | undefined;
    if (input.items) {
      const taxRate = input.taxRate ?? inv.taxRate;
      const discount = input.discount ?? inv.discount;
      totals = calcTotals(input.items, taxRate, discount);
      newItems = input.items.map((it) => ({
        description: it.description,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        total: lineTotal(it.quantity, it.unitPrice),
        repairOrderId: it.repairOrderId ?? undefined,
      }));
    } else if (input.taxRate !== undefined || input.discount !== undefined) {
      // recalc with existing items
      const taxRate = input.taxRate ?? inv.taxRate;
      const discount = input.discount ?? inv.discount;
      const existingItems = inv.items.map((it) => ({ quantity: it.quantity, unitPrice: it.unitPrice }));
      totals = calcTotals(existingItems, taxRate, discount);
    }

    const data: any = {};
    if (input.status !== undefined) data.status = input.status;
    if (input.dueDate !== undefined) data.dueDate = input.dueDate ? new Date(input.dueDate) : null;
    if (input.taxRate !== undefined) data.taxRate = input.taxRate;
    if (input.discount !== undefined) data.discount = input.discount;
    if (input.notes !== undefined) data.notes = input.notes;
    if (input.terms !== undefined) data.terms = input.terms;
    if (totals) {
      data.subtotal = totals.subtotal;
      data.taxAmount = totals.taxAmount;
      data.total = totals.total;
    }

    return invoiceRepository.update(id, data, newItems);
  },

  async delete(id: number) {
    const inv = await invoiceRepository.findById(id);
    if (!inv) throw new NotFoundError("Invoice not found");
    // An issued invoice number must never disappear or be reused: issued invoices can only be cancelled
    if (inv.status !== InvoiceStatus.DRAFT) {
      throw new ConflictError("Only draft invoices can be deleted. Cancel the invoice instead.");
    }
    return invoiceRepository.delete(id);
  },
};
