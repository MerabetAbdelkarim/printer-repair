import { Router } from "express";
import { printerController } from "../controllers";
import { authenticate, authorize } from "../middleware";
import { validate } from "../middleware/validate";
import { createPrinterSchema, updatePrinterSchema } from "../validators";
import { Role } from "../types";

const router = Router();

router.use(authenticate);

router.get("/search", printerController.search);
router.get("/catalog", printerController.catalog);
router.get("/", printerController.findAll);
router.get("/:id", printerController.findById);
router.post("/", authorize(Role.ADMIN, Role.WORKER), validate(createPrinterSchema), printerController.create);
router.put("/:id", authorize(Role.ADMIN, Role.WORKER), validate(updatePrinterSchema), printerController.update);
router.delete("/:id", authorize(Role.ADMIN), printerController.delete);

export default router;
