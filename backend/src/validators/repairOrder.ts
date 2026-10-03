import { z } from "zod";

export const createRepairOrderSchema = z.object({
  customerId: z.number({ required_error: "Customer is required" }),
  printerId: z.number({ required_error: "Printer is required" }),
  customerProblem: z.string().optional(),
  technicianNotes: z.string().optional(),
  diagnosis: z.string().optional(),
  partsReplaced: z.string().optional(),
  notes: z.string().optional(),
});

export const updateRepairOrderSchema = z.object({
  customerProblem: z.string().optional(),
  technicianNotes: z.string().optional(),
  diagnosis: z.string().optional(),
  partsReplaced: z.string().optional(),
  notes: z.string().optional(),
  status: z.string().optional(),
});

export type CreateRepairOrderSchema = z.infer<typeof createRepairOrderSchema>;
export type UpdateRepairOrderSchema = z.infer<typeof updateRepairOrderSchema>;
