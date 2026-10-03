import { schedule, type ScheduledTask } from "node-cron";
import { backupConfig } from "../config/backup";
import { backupService } from "../services/backupService";
import prisma from "../prisma/client";

let scheduledTask: ScheduledTask | null = null;

async function getSystemUserId(): Promise<number> {
  const admin = await prisma.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: { id: "asc" },
  });
  if (!admin) throw new Error("No active admin user found for automatic backup");
  return admin.id;
}

function getCronExpression(): string {
  const [hours, minutes] = backupConfig.autoBackupTime.split(":");
  const h = parseInt(hours, 10);
  const m = parseInt(minutes, 10);

  switch (backupConfig.autoBackupFrequency) {
    case "daily":
      return `${m} ${h} * * *`;
    case "weekly":
      return `${m} ${h} * * 0`;
    case "monthly":
      return `${m} ${h} 1 * *`;
    default:
      return `${m} ${h} * * *`;
  }
}

export function startAutoBackup() {
  if (!backupConfig.featureEnabled) {
    console.log("[Scheduler] Backup feature is disabled (BACKUP_FEATURE_ENABLED is not true)");
    return;
  }

  if (!backupConfig.autoBackupEnabled) {
    console.log("[Scheduler] Auto backup is disabled");
    return;
  }

  if (scheduledTask) {
    scheduledTask.stop();
  }

  const cronExpr = getCronExpression();
  console.log(`[Scheduler] Starting auto backup with cron: ${cronExpr}`);

  scheduledTask = schedule(cronExpr, async () => {
    console.log("[Scheduler] Running automatic backup...");
    try {
      const userId = await getSystemUserId();
      await backupService.createBackup(userId, "Automatic backup");
      console.log("[Scheduler] Automatic backup completed");

      await backupService.runRetentionPolicy(userId);
      console.log("[Scheduler] Retention policy applied");
    } catch (error) {
      console.error("[Scheduler] Automatic backup failed:", error);
    }
  });

  console.log(`[Scheduler] Auto backup scheduled (${backupConfig.autoBackupFrequency} at ${backupConfig.autoBackupTime})`);
}

export function stopAutoBackup() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log("[Scheduler] Auto backup stopped");
  }
}
