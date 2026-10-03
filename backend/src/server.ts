import app from "./app";
import { config } from "./config";
import { startAutoBackup } from "./scheduler/backupScheduler";

const server = app.listen(config.port, () => {
  console.log(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
  startAutoBackup();
});

process.on("unhandledRejection", (reason: Error) => {
  console.error("Unhandled Rejection:", reason.message);
  server.close(() => process.exit(1));
});

process.on("uncaughtException", (error: Error) => {
  console.error("Uncaught Exception:", error.message);
  process.exit(1);
});
