import { z } from "zod";
import { optionalText } from "./common";

export const createCustomerSchema = z.object({
  fullName: z
    .string({ required_error: "Full name is required" })
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must not exceed 100 characters"),
  phone: z
    .string({ required_error: "Phone is required" })
    .min(1, "Phone cannot be empty"),
  secondaryPhone: optionalText,
  city: optionalText,
  address: optionalText,
  notes: optionalText,
  isInstitution: z.boolean().optional(),
  taxId: optionalText,
});

export const updateCustomerSchema = z.object({
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must not exceed 100 characters")
    .optional(),
  phone: z
    .string()
    .min(1, "Phone cannot be empty")
    .optional(),
  secondaryPhone: optionalText,
  city: optionalText,
  address: optionalText,
  notes: optionalText,
  isInstitution: z.boolean().optional(),
  taxId: optionalText,
});

export type CreateCustomerSchema = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerSchema = z.infer<typeof updateCustomerSchema>;
