import { z } from "zod";

// Amounts are stored as DECIMAL(12,2): reject sub-cent input instead of silently rounding it
const twoDecimals = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;
const amount = (label: string) =>
  z.number()
    .min(0, `${label} must be >= 0`)
    .max(9_999_999_999.99, `${label} is too large`)
    .refine(twoDecimals, `${label} must have at most 2 decimal places`);
const taxRate = z.number().min(0).max(100).refine(twoDecimals, "Tax rate must have at most 2 decimal places");

const invoiceItemSchema = z.object({
  description: z.string().min(1, "Description is required"),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
  unitPrice: amount("Unit price"),
  repairOrderId: z.number().int().positive().optional(),
});

export const createInvoiceSchema = z.object({
  customerId: z.number().int().positive(),
  dueDate: z.string().optional(),
  taxRate: taxRate.optional(),
  discount: amount("Discount").optional(),
  notes: z.string().optional(),
  terms: z.string().optional(),
  items: z.array(invoiceItemSchema).min(1, "At least one item is required"),
});

export const updateInvoiceSchema = z.object({
  status: z.enum(["DRAFT", "SENT", "PAID", "OVERDUE", "CANCELLED"]).optional(),
  dueDate: z.string().optional(),
  taxRate: taxRate.optional(),
  discount: amount("Discount").optional(),
  notes: z.string().optional(),
  terms: z.string().optional(),
  items: z.array(invoiceItemSchema).optional(),
});
