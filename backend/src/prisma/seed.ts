import prisma from "./client";
import { seedUsers } from "./seed/users";
import { seedCustomers } from "./seed/customers";
import { seedPrinters } from "./seed/printers";
import { seedRepairOrders } from "./seed/repair-orders";
import { resetSerialCounter, resetOrderCounter } from "./seed/utils";

async function main(): Promise<void> {
  console.log("\n🌱 Starting database seeder...\n");

  console.log("🗑️  Clearing existing data...");
  await prisma.repairOrder.deleteMany();
  await prisma.printer.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();
  console.log("✓ Existing data cleared\n");

  resetSerialCounter();
  resetOrderCounter();

  const { adminId, workerIds } = await seedUsers();
  const customerIds = await seedCustomers(300);
  const printerIds = await seedPrinters(customerIds, 700);

  await seedRepairOrders({
    customerIds,
    printerIds,
    adminId,
    workerIds,
    targetCount: 3000,
  });

  const userCount = await prisma.user.count();
  const customerCount = await prisma.customer.count();
  const printerCount = await prisma.printer.count();
  const orderCount = await prisma.repairOrder.count();

  console.log("\n📊 Seed Summary:");
  console.log(`  Users:          ${userCount}`);
  console.log(`  Customers:      ${customerCount}`);
  console.log(`  Printers:       ${printerCount}`);
  console.log(`  Repair Orders:  ${orderCount}`);
  console.log("\n✅ Seeding completed successfully!\n");
}

main()
  .catch((e) => {
    console.error("\n❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
