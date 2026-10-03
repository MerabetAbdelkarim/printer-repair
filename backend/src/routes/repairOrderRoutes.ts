import { Router } from "express";
import { repairOrderController } from "../controllers";
import { authenticate, authorize } from "../middleware";
import { validate } from "../middleware/validate";
import { createRepairOrderSchema, updateRepairOrderSchema } from "../validators";
import { Role } from "../types";

const router = Router();

router.use(authenticate);

router.get("/", repairOrderController.findAll);
router.get("/kanban", repairOrderController.findKanban);
router.get("/stats", repairOrderController.getStats);
router.get("/:id", repairOrderController.findById);
router.post("/", validate(createRepairOrderSchema), repairOrderController.create);
router.put("/:id", authorize(Role.ADMIN, Role.WORKER), validate(updateRepairOrderSchema), repairOrderController.update);
router.delete("/:id", authorize(Role.ADMIN), repairOrderController.delete);

export default router;
