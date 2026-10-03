// Creates the first ADMIN account on an empty (e.g. freshly deployed) database.
// Usage: DATABASE_URL=<target> npm run create-admin  [ADMIN_USERNAME=admin ADMIN_FULLNAME="..."]
// Prints a temporary password once; the account must change it at first login.
import bcrypt from "bcrypt";
import prisma from "./client";
import { generateTemporaryPassword } from "../utils/password";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  // Show where we are writing (host/database only, never the password)
  const { host, pathname } = new URL(url);
  console.log(`Target database: ${host}${pathname}`);

  const username = process.env.ADMIN_USERNAME?.trim() || "admin";
  const fullName = process.env.ADMIN_FULLNAME?.trim() || "مشرف النظام";

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    console.log(`User "${username}" already exists on this database — nothing changed.`);
    return;
  }

  const temporaryPassword = generateTemporaryPassword(12);
  await prisma.user.create({
    data: {
      fullName,
      username,
      passwordHash: await bcrypt.hash(temporaryPassword, 12),
      role: "ADMIN",
      isActive: true,
      mustChangePassword: true,
    },
  });

  console.log(`Created ADMIN "${username}".`);
  console.log(`Temporary password (shown once, must be changed at first login): ${temporaryPassword}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
