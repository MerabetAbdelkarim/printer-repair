-- Make Printer a standalone entity with Customer relationship
-- Add customerId to Printer
ALTER TABLE "Printer" ADD COLUMN "customerId" INTEGER;

-- Add new per-repair-order fields to RepairOrder
ALTER TABLE "RepairOrder" ADD COLUMN "printerId" INTEGER;
ALTER TABLE "RepairOrder" ADD COLUMN "customerProblem" TEXT;
ALTER TABLE "RepairOrder" ADD COLUMN "technicianNotes" TEXT;
ALTER TABLE "RepairOrder" ADD COLUMN "diagnosis" TEXT;
ALTER TABLE "RepairOrder" ADD COLUMN "partsReplaced" TEXT;

-- Migrate customerId from RepairOrder to Printer (existing printers belong to the same customer as their repair order)
UPDATE "Printer" p
SET "customerId" = ro."customerId"
FROM "RepairOrder" ro
WHERE p."repairOrderId" = ro.id;

-- Migrate customerProblem and technicianNotes from Printer to RepairOrder
UPDATE "RepairOrder" ro
SET "customerProblem" = p."customerProblem",
    "technicianNotes" = p."technicianNotes"
FROM "Printer" p
WHERE p."repairOrderId" = ro.id;

-- Set printerId on RepairOrder (link each repair order to its existing printer)
UPDATE "RepairOrder" ro
SET "printerId" = p.id
FROM "Printer" p
WHERE p."repairOrderId" = ro.id;

-- Drop old Printer-to-RepairOrder relationship
ALTER TABLE "Printer" DROP CONSTRAINT IF EXISTS "Printer_repairOrderId_fkey";
DROP INDEX IF EXISTS "Printer_repairOrderId_key";
ALTER TABLE "Printer" DROP COLUMN "repairOrderId";
ALTER TABLE "Printer" DROP COLUMN "customerProblem";
ALTER TABLE "Printer" DROP COLUMN "technicianNotes";

-- Nullify duplicate serial numbers to allow unique constraint
UPDATE "Printer" p1
SET "serialNumber" = NULL
WHERE p1."serialNumber" IS NOT NULL
AND EXISTS (
  SELECT 1 FROM "Printer" p2
  WHERE p2."serialNumber" = p1."serialNumber"
  AND p2.id < p1.id
);

-- Add unique constraint on serialNumber (prevents duplicate printers)
CREATE UNIQUE INDEX "Printer_serialNumber_key" ON "Printer"("serialNumber");

-- Make customerId required
ALTER TABLE "Printer" ALTER COLUMN "customerId" SET NOT NULL;

-- Make printerId required
ALTER TABLE "RepairOrder" ALTER COLUMN "printerId" SET NOT NULL;

-- Add new foreign keys
ALTER TABLE "Printer" ADD CONSTRAINT "Printer_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RepairOrder" ADD CONSTRAINT "RepairOrder_printerId_fkey" FOREIGN KEY ("printerId") REFERENCES "Printer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
