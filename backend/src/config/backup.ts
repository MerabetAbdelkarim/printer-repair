import path from "path";

export const backupConfig = {
  // Backups shell out to the local PostgreSQL Docker container, so they are off unless explicitly enabled
  // (hosted deployments rely on the database provider's own backups instead)
  featureEnabled: process.env.BACKUP_FEATURE_ENABLED === "true",
  backupDir: path.resolve(__dirname, "../../backups"),
  dockerContainer: process.env.POSTGRES_CONTAINER || "app-postgres",
  dbUser: process.env.POSTGRES_USER || "postgres",
  dbName: process.env.POSTGRES_DB || "app_print",
  autoBackupEnabled: process.env.BACKUP_AUTO_ENABLED === "true" || false,
  autoBackupFrequency: (process.env.BACKUP_AUTO_FREQUENCY || "daily") as "daily" | "weekly" | "monthly",
  autoBackupTime: process.env.BACKUP_AUTO_TIME || "02:00",
  retentionCount: parseInt(process.env.BACKUP_RETENTION_COUNT || "30", 10),
};
