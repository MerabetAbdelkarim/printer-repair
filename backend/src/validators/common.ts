import { z } from "zod";

// Optional free-text field: trimmed, and an empty value is stored as NULL ("no value"), never as "".
// This matters for unique columns such as Printer.serialNumber: PostgreSQL accepts any number of NULLs
// but only one "", so a second printer without a serial number used to fail.
export const optionalText = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : value))
  .nullish();
