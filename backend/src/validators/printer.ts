import { z } from "zod";
import { optionalText } from "./common";

export const createPrinterSchema = z.object({
  customerId: z.number({ required_error: "Customer is required" }),
  brand: z
    .string({ required_error: "Brand is required" })
    .min(1, "Brand cannot be empty"),
  model: z
    .string({ required_error: "Model is required" })
    .min(1, "Model cannot be empty"),
  serialNumber: optionalText,
  printerType: optionalText,
  color: optionalText,
});

export const updatePrinterSchema = z.object({
  brand: z.string().min(1, "Brand cannot be empty").optional(),
  model: z.string().min(1, "Model cannot be empty").optional(),
  serialNumber: optionalText,
  printerType: optionalText,
  color: optionalText,
});

export type CreatePrinterSchema = z.infer<typeof createPrinterSchema>;
export type UpdatePrinterSchema = z.infer<typeof updatePrinterSchema>;
