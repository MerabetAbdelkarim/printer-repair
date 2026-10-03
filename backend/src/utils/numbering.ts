import { Prisma } from "@prisma/client";

// One fixed advisory-lock key per numbered document type
export const NUMBERING_LOCKS = {
  repairOrder: 4201,
  invoice: 4202,
} as const;

// Serialises number generation for one document type. The lock is held until the surrounding
// transaction commits, so the next caller reads the latest number only after the previous row is visible.
export async function lockNumbering(tx: Prisma.TransactionClient, key: number): Promise<void> {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(${key}::bigint)::text`;
}

// "PR-2026-000041" -> "PR-2026-000042"; starts at 000001 when there is no previous number
export function nextNumber(prefix: string, latest?: string | null): string {
  let seq = 1;
  if (latest) {
    const n = parseInt(latest.split("-").pop() || "0", 10);
    if (!isNaN(n)) seq = n + 1;
  }
  return `${prefix}${String(seq).padStart(6, "0")}`;
}
