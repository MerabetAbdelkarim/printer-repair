import { Router } from "express";
import compression from "compression";
import { offlineController } from "../controllers/offlineController";
import { authenticate } from "../middleware";

const router = Router();

// Read-only copy of the shop data, kept on the device for searching while offline
// ~2.6 MB of JSON shrinks to ~300 KB gzipped, which matters on mobile data
router.get("/snapshot", authenticate, compression(), offlineController.getSnapshot);

export default router;
