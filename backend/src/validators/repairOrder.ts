import { z } from "zod";
import { createCustomerSchema } from "./customer";
import { createPrinterSchema } from "./printer";

export const createRepairOrderSchema = z.object({
  customerId: z.number({ required_error: "Customer is required" }),
  printerId: z.number({ required_error: "Printer is required" }),
  customerProblem: z.string().optional(),
  technicianNotes: z.string().optional(),
  diagnosis: z.string().optional(),
  partsReplaced: z.string().optional(),
  notes: z.string().optional(),
  cartridgeReceived: z.boolean().optional(),
});

export const updateRepairOrderSchema = z.object({
  customerProblem: z.string().optional(),
  technicianNotes: z.string().optional(),
  diagnosis: z.string().optional(),
  partsReplaced: z.string().optional(),
  notes: z.string().optional(),
  status: z.string().optional(),
  cartridgeReceived: z.boolean().optional(),
});

/**
 * Counter intake in one request: an existing or new customer, an existing or new printer, and the
 * order. Everything is saved together or nothing is (see repairOrderRepository.intake).
 */
export const intakeSchema = z
  .object({
    customerId: z.number().optional(),
    newCustomer: createCustomerSchema.pick({ fullName: true, phone: true }).optional(),
    printerId: z.number().optional(),
    newPrinter: createPrinterSchema.omit({ customerId: true }).optional(),
    customerProblem: z.string().trim().optional(),
    technicianNotes: z.string().trim().optional(),
    notes: z.string().trim().optional(),
    cartridgeReceived: z.boolean().optional(),
  })
  .refine((d) => (d.customerId === undefined) !== (d.newCustomer === undefined), {
    message: "Choose an existing customer or enter a new one",
    path: ["customerId"],
  })
  .refine((d) => (d.printerId === undefined) !== (d.newPrinter === undefined), {
    message: "Choose an existing printer or enter a new one",
    path: ["printerId"],
  })
  .refine((d) => !(d.newCustomer && d.printerId !== undefined), {
    message: "A new customer cannot have an existing printer",
    path: ["printerId"],
  });

export type CreateRepairOrderSchema = z.infer<typeof createRepairOrderSchema>;
export type UpdateRepairOrderSchema = z.infer<typeof updateRepairOrderSchema>;
export type IntakeSchema = z.infer<typeof intakeSchema>;
