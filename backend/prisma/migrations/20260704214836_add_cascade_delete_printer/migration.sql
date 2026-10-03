-- DropForeignKey
ALTER TABLE "Printer" DROP CONSTRAINT "Printer_repairOrderId_fkey";

-- AddForeignKey
ALTER TABLE "Printer" ADD CONSTRAINT "Printer_repairOrderId_fkey" FOREIGN KEY ("repairOrderId") REFERENCES "RepairOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
