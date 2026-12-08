import prisma from "../prisma/client";

// Everything the app needs to keep searching and viewing records without a connection.
// The frontend rebuilds the usual API responses from these flat lists (see frontend/src/offline).
// No secrets: users carry only what is shown next to records (never password hashes).
export const offlineRepository = {
  async getSnapshot() {
    const [users, customers, printers, repairOrders, invoices] = await Promise.all([
      prisma.user.findMany({ select: { id: true, fullName: true, username: true } }),
      prisma.customer.findMany({ orderBy: { id: "asc" } }),
      prisma.printer.findMany({ orderBy: { id: "asc" } }),
      prisma.repairOrder.findMany({ orderBy: { id: "asc" } }),
      prisma.invoice.findMany({ orderBy: { id: "asc" }, include: { items: true } }),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      users,
      customers,
      printers,
      repairOrders,
      invoices,
    };
  },
};
