import { Router } from "express";
import { userController } from "../controllers";
import { authenticate, authorize } from "../middleware";
import { validate } from "../middleware/validate";
import { createUserSchema, updateUserSchema } from "../validators";
import { Role } from "../types";

const router = Router();

router.use(authenticate);
router.use(authorize(Role.ADMIN));

router.get("/", userController.findAll);
router.get("/:id", userController.findById);
router.get("/:id/dependencies", userController.getDependencies);
router.post("/", validate(createUserSchema), userController.create);
router.put("/:id", validate(updateUserSchema), userController.update);
router.delete("/:id", userController.delete);
router.patch("/:id/toggle-active", userController.toggleActive);
router.post("/:id/reset-password", userController.resetPassword);

export default router;
