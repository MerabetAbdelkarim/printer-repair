import { Router } from "express";
import { backupController } from "../controllers/backupController";
import { authenticate, authorize } from "../middleware";
import { Role } from "../types";
import { backupConfig } from "../config/backup";
import { NotFoundError } from "../utils/errors";

const router = Router();

router.use(authenticate);
router.use(authorize(Role.ADMIN));

// Tells the UI whether to show the backup section
router.get("/feature", (_req, res) => {
  res.status(200).json({ success: true, data: { enabled: backupConfig.featureEnabled } });
});

router.use((_req, _res, next) => {
  if (!backupConfig.featureEnabled) {
    return next(new NotFoundError("Backups are disabled on this server"));
  }
  next();
});

router.get("/", backupController.list);
router.get("/logs", backupController.getLogs);
router.get("/scheduler", backupController.getSchedulerStatus);
router.post("/", backupController.create);
router.get("/:id", backupController.getById);
router.get("/:backupId/download", backupController.download);
router.post("/:backupId/restore", backupController.restore);
router.delete("/:id", backupController.delete);

export default router;
