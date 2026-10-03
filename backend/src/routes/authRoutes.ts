import { Router } from "express";
import { authController } from "../controllers";
import { authenticate } from "../middleware";
import { loginSchema, changePasswordSchema } from "../validators";
import { validate } from "../middleware/validate";

const router = Router();

router.post("/login", validate(loginSchema), authController.login);
router.get("/me", authenticate, authController.me);
router.put("/change-password", authenticate, validate(changePasswordSchema), authController.changePassword);

export default router;
