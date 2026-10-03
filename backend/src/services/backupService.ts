import { exec } from "child_process";
import { promisify } from "util";
import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, unlinkSync, statSync } from "fs";
import { join } from "path";
import { backupConfig } from "../config/backup";
import { backupRepository } from "../repositories/backupRepository";
import { BadRequestError, NotFoundError } from "../utils/errors";

const execAsync = promisify(exec);

function generateBackupId(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const time = now.toTimeString().slice(0, 8).replace(/:/g, "");
  const random = Math.random().toString(36).slice(2, 6);
  return `backup_${date}_${time}_${random}`;
}

function computeChecksum(filePath: string): string {
  const data = readFileSync(filePath);
  return createHash("sha256").update(data).digest("hex");
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function runCommand(cmd: string): Promise<string> {
  try {
    const { stdout, stderr } = await execAsync(cmd, { timeout: 300000 });
    if (stderr && !stderr.includes("NOTICE") && !stderr.includes("WARNING")) {
      console.error("[Backup] Command stderr:", stderr);
    }
    return stdout;
  } catch (error: any) {
    console.error("[Backup] Command failed:", cmd, error.message);
    throw error;
  }
}

async function countRecords(): Promise<number> {
  const result = await runCommand(
    `docker exec ${backupConfig.dockerContainer} psql -U ${backupConfig.dbUser} -d ${backupConfig.dbName} -t -c "SELECT COUNT(*) FROM \\"RepairOrder\\";"`
  );
  const count = parseInt(result.trim(), 10);
  return isNaN(count) ? 0 : count;
}

export const backupService = {
  async createBackup(userId: number, notes?: string) {
    if (!existsSync(backupConfig.backupDir)) {
      mkdirSync(backupConfig.backupDir, { recursive: true });
    }

    const backupId = generateBackupId();
    const fileName = `${backupId}.sql`;
    const filePath = join(backupConfig.backupDir, fileName);

    const backup = await backupRepository.create({
      backupId,
      type: "MANUAL",
      status: "RUNNING",
      filePath,
      fileName,
      fileSize: 0,
      checksum: "",
      createdBy: userId,
      recordCount: 0,
      notes,
    });

    await backupRepository.logEvent({
      backupId: backup.id,
      action: "BACKUP_STARTED",
      userId,
      result: "SUCCESS",
    });

    try {
      await runCommand(
        `docker exec ${backupConfig.dockerContainer} pg_dump -U ${backupConfig.dbUser} -d ${backupConfig.dbName} --no-owner --no-acl --clean --if-exists > "${filePath}"`
      );

      const stats = statSync(filePath);
      const fileSize = stats.size;
      const checksum = computeChecksum(filePath);
      const recordCount = await countRecords();

      await backupRepository.updateStatus(backup.id, "COMPLETED", {
        completedAt: new Date(),
        fileSize,
        checksum,
        recordCount,
      });

      await backupRepository.logEvent({
        backupId: backup.id,
        action: "BACKUP_CREATED",
        userId,
        result: "SUCCESS",
        details: `Size: ${formatFileSize(fileSize)}, Records: ${recordCount}`,
      });

      return backupRepository.findById(backup.id);
    } catch (error: any) {
      const errorMessage = error.message || "Unknown error during backup";

      await backupRepository.updateStatus(backup.id, "FAILED", {
        completedAt: new Date(),
        errorMessage,
      });

      await backupRepository.logEvent({
        backupId: backup.id,
        action: "BACKUP_FAILED",
        userId,
        result: "FAILED",
        details: errorMessage,
      });

      throw new BadRequestError(`Backup failed: ${errorMessage}`);
    }
  },

  async restoreBackup(backupId: string, userId: number) {
    const backup = await backupRepository.findByBackupId(backupId);
    if (!backup) {
      throw new NotFoundError("Backup not found");
    }

    if (backup.status !== "COMPLETED") {
      throw new BadRequestError("Cannot restore a backup that is not completed");
    }

    if (!backup.filePath || !existsSync(backup.filePath)) {
      throw new BadRequestError("Backup file not found on disk");
    }

    const currentChecksum = computeChecksum(backup.filePath);
    if (currentChecksum !== backup.checksum) {
      throw new BadRequestError("Backup file integrity check failed — file may be corrupted");
    }

    const safetyBackupId = generateBackupId();
    const safetyFileName = `${safetyBackupId}_safety.sql`;
    const safetyFilePath = join(backupConfig.backupDir, safetyFileName);

    const safetyRecord = await backupRepository.create({
      backupId: safetyBackupId,
      type: "SAFETY",
      status: "RUNNING",
      filePath: safetyFilePath,
      fileName: safetyFileName,
      fileSize: 0,
      checksum: "",
      createdBy: userId,
      recordCount: 0,
      notes: `Safety backup before restoring ${backupId}`,
    });

    await backupRepository.logEvent({
      backupId: safetyRecord.id,
      action: "SAFETY_BACKUP_STARTED",
      userId,
      result: "SUCCESS",
    });

    try {
      await runCommand(
        `docker exec ${backupConfig.dockerContainer} pg_dump -U ${backupConfig.dbUser} -d ${backupConfig.dbName} --no-owner --no-acl --clean --if-exists > "${safetyFilePath}"`
      );

      const safetyStats = statSync(safetyFilePath);
      const safetyChecksum = computeChecksum(safetyFilePath);

      await backupRepository.updateStatus(safetyRecord.id, "COMPLETED", {
        completedAt: new Date(),
        fileSize: safetyStats.size,
        checksum: safetyChecksum,
      });

      await backupRepository.logEvent({
        backupId: safetyRecord.id,
        action: "SAFETY_BACKUP_CREATED",
        userId,
        result: "SUCCESS",
        details: `Safety backup: ${safetyBackupId}`,
      });
    } catch (error: any) {
      await backupRepository.updateStatus(safetyRecord.id, "FAILED", {
        completedAt: new Date(),
        errorMessage: error.message,
      });

      throw new BadRequestError(`Safety backup failed: ${error.message}. Restore aborted for safety.`);
    }

    await backupRepository.updateStatus(backup.id, "RESTORING");
    await backupRepository.logEvent({
      backupId: backup.id,
      action: "RESTORE_STARTED",
      userId,
      result: "SUCCESS",
      details: `Restoring from ${backupId}, safety backup: ${safetyBackupId}`,
    });

    try {
      await runCommand(
        `docker exec -i ${backupConfig.dockerContainer} psql -U ${backupConfig.dbUser} -d ${backupConfig.dbName} < "${backup.filePath}"`
      );

      await backupRepository.updateStatus(backup.id, "COMPLETED", {
        completedAt: new Date(),
      });

      await backupRepository.logEvent({
        backupId: backup.id,
        action: "RESTORE_COMPLETED",
        userId,
        result: "SUCCESS",
        details: `Restored from ${backupId}`,
      });

      return backupRepository.findById(backup.id);
    } catch (error: any) {
      await backupRepository.logEvent({
        backupId: backup.id,
        action: "RESTORE_FAILED",
        userId,
        result: "FAILED",
        details: error.message,
      });

      await backupRepository.updateStatus(backup.id, "COMPLETED", {
        completedAt: new Date(),
      });

      throw new BadRequestError(
        `Restore failed: ${error.message}. Safety backup ${safetyBackupId} is available for manual recovery.`
      );
    }
  },

  async deleteBackup(id: number, userId: number) {
    const backup = await backupRepository.findById(id);
    if (!backup) {
      throw new NotFoundError("Backup not found");
    }

    if (backup.type === "SAFETY") {
      throw new BadRequestError("Cannot delete a safety backup while it may be needed for recovery");
    }

    const completedCount = await backupRepository.countCompleted();
    if (completedCount <= 1) {
      throw new BadRequestError("Cannot delete the last completed backup");
    }

    if (backup.filePath && existsSync(backup.filePath)) {
      unlinkSync(backup.filePath);
    }

    await backupRepository.delete(id);

    await backupRepository.logEvent({
      action: "BACKUP_DELETED",
      userId,
      result: "SUCCESS",
      details: `Deleted backup ${backup.backupId}`,
    });

    return { success: true };
  },

  async getBackupFilePath(backupId: string): Promise<{ filePath: string; fileName: string }> {
    const backup = await backupRepository.findByBackupId(backupId);
    if (!backup) {
      throw new NotFoundError("Backup not found");
    }

    if (backup.status !== "COMPLETED") {
      throw new BadRequestError("Backup is not completed");
    }

    if (!backup.filePath || !existsSync(backup.filePath)) {
      throw new BadRequestError("Backup file not found on disk");
    }

    return {
      filePath: backup.filePath,
      fileName: backup.fileName || `${backupId}.sql`,
    };
  },

  async getBackups(page?: number, limit?: number) {
    return backupRepository.findAll({ page, limit });
  },

  async getBackup(id: number) {
    const backup = await backupRepository.findById(id);
    if (!backup) {
      throw new NotFoundError("Backup not found");
    }
    return backup;
  },

  async runRetentionPolicy(userId: number) {
    const retentionCount = backupConfig.retentionCount;
    const completedBackups = await backupRepository.findCompleted();

    const manualBackups = completedBackups.filter((b) => b.type === "MANUAL");
    if (manualBackups.length <= retentionCount) {
      return { deleted: 0 };
    }

    const toDelete = manualBackups.slice(retentionCount);
    let deleted = 0;

    for (const backup of toDelete) {
      try {
        if (backup.filePath && existsSync(backup.filePath)) {
          unlinkSync(backup.filePath);
        }
        await backupRepository.delete(backup.id);
        deleted++;
      } catch (error) {
        console.error(`[Backup] Failed to delete old backup ${backup.backupId}:`, error);
      }
    }

    if (deleted > 0) {
      await backupRepository.logEvent({
        action: "RETENTION_CLEANUP",
        userId,
        result: "SUCCESS",
        details: `Deleted ${deleted} old backups (retention: ${retentionCount})`,
      });
    }

    return { deleted };
  },

  async getLogs(page?: number, limit?: number, backupId?: number) {
    return backupRepository.getLogs({ page, limit, backupId });
  },

  getSchedulerStatus() {
    return {
      enabled: backupConfig.autoBackupEnabled,
      frequency: backupConfig.autoBackupFrequency,
      time: backupConfig.autoBackupTime,
      retentionCount: backupConfig.retentionCount,
    };
  },
};
