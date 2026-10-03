import { Router } from "express";
import { authController } from "../controllers";
import { authenticate } from "../middleware";
import { loginSchema, changePasswordSchema } from "../validators";
import { validate } from "../middleware/validate";
import { loginPerIpLimiter, loginPerAccountLimiter, changePasswordLimiter } from "../middleware/rateLimit";

const router = Router();

router.post("/login", loginPerIpLimiter, loginPerAccountLimiter, validate(loginSchema), authController.login);
router.get("/me", authenticate, authController.me);
router.put("/change-password", authenticate, changePasswordLimiter, validate(changePasswordSchema), authController.changePassword);

export default router;
