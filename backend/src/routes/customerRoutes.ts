import { Router } from "express";
import { customerController } from "../controllers";
import { authenticate, authorize } from "../middleware";
import { validate } from "../middleware/validate";
import { createCustomerSchema, updateCustomerSchema } from "../validators";
import { Role } from "../types";

const router = Router();

router.use(authenticate);

router.get("/search", customerController.search);
router.get("/", customerController.findAll);
router.get("/:id", customerController.findById);
router.get("/:id/dependencies", authorize(Role.ADMIN), customerController.getDependencies);
// Workers create customers from the repair-order wizard; editing and deleting stay admin-only
router.post("/", authorize(Role.ADMIN, Role.WORKER), validate(createCustomerSchema), customerController.create);
router.put("/:id", authorize(Role.ADMIN), validate(updateCustomerSchema), customerController.update);
router.delete("/:id", authorize(Role.ADMIN), customerController.delete);

export default router;
