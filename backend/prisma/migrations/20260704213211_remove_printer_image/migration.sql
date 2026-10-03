/*
  Warnings:

  - You are about to drop the `PrinterImage` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "PrinterImage" DROP CONSTRAINT "PrinterImage_repairOrderId_fkey";

-- DropTable
DROP TABLE "PrinterImage";
