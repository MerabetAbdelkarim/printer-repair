import { PrismaClient, Prisma } from "@prisma/client";

// Money columns are Decimal; send them to clients as JSON numbers (12.5) rather than strings ("12.5")
(Prisma.Decimal.prototype as unknown as { toJSON: () => number }).toJSON = function (this: Prisma.Decimal) {
  return this.toNumber();
};

const prisma = new PrismaClient();

export default prisma;
