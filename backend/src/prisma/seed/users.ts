import bcrypt from "bcrypt";
import prisma from "../client";
import { generateTemporaryPassword } from "../../utils/password";

const WORKERS = [
  { fullName: "خالد الحربي", username: "khalid.harbi" },
  { fullName: "فيصل القحطاني", username: "faisal.qahtani" },
  { fullName: "سلطان العتيبي", username: "sultan.otaibi" },
  { fullName: "ناصر الزهراني", username: "nasser.zahrani" },
  { fullName: "مشعل الشمري", username: "mishal.shamri" },
  { fullName: "بدر الدوسري", username: "badr.dosari" },
  { fullName: "عبدالمجيد الغامدي", username: "abdalmejid.ghamdi" },
  { fullName: "راشد السبيعي", username: "rashid.subaie" },
  { fullName: "تركي الجهني", username: "turki.juhani" },
  { fullName: "ماجد العازمي", username: "majed.azmi" },
  { fullName: "هاني البقمي", username: "hani.bugmi" },
  { fullName: "باسل الثبيتي", username: "basel.thubaity" },
  { fullName: "مروان الحجي", username: "marwan.hajji" },
  { fullName: "أسامة السديري", username: "osama.sudairi" },
  { fullName: "معاذ الرشيد", username: "muaz.rashid" },
];

export async function seedUsers(): Promise<{ adminId: number; workerIds: number[] }> {
  // Never seed a well-known password: use the one provided, or generate one and print it once
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || generateTemporaryPassword(12);
  const workerPassword = process.env.SEED_WORKER_PASSWORD || generateTemporaryPassword(12);

  const salt = await bcrypt.genSalt(12);
  const adminHash = await bcrypt.hash(adminPassword, salt);
  const workerHash = await bcrypt.hash(workerPassword, salt);

  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      fullName: "مشرف النظام",
      username: "admin",
      passwordHash: adminHash,
      role: "ADMIN",
      isActive: true,
      mustChangePassword: true,
    },
  });

  const workerIds: number[] = [];

  for (const w of WORKERS) {
    const user = await prisma.user.upsert({
      where: { username: w.username },
      update: {},
      create: {
        fullName: w.fullName,
        username: w.username,
        passwordHash: workerHash,
        role: "WORKER",
        isActive: true,
        mustChangePassword: true,
      },
    });
    workerIds.push(user.id);
  }

  console.log(`✓ Created ${1 + WORKERS.length} users (1 admin + ${WORKERS.length} workers)`);
  console.log("  Initial passwords (shown once, must be changed at first login):");
  console.log(`    admin   : ${process.env.SEED_ADMIN_PASSWORD ? "(from SEED_ADMIN_PASSWORD)" : adminPassword}`);
  console.log(`    workers : ${process.env.SEED_WORKER_PASSWORD ? "(from SEED_WORKER_PASSWORD)" : workerPassword}`);
  return { adminId: admin.id, workerIds };
}
