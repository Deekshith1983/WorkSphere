import { Router } from "express";

import { authController } from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth";
import { createRateLimiter } from "../middleware/rateLimit";
import { validateRequest } from "../middleware/validate";
import {
  changePasswordSchema,
  loginSchema,
} from "../validators/auth.validator";

const router = Router();

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 10,
  message: "Too many login attempts. Please try again in 15 minutes.",
});

router.post(
  "/login",
  loginRateLimiter,
  validateRequest({ body: loginSchema }),
  authController.login
);

router.post("/logout", authenticate, authController.logout);

router.get("/me", authenticate, authController.me);

router.post(
  "/change-password",
  authenticate,
  validateRequest({ body: changePasswordSchema }),
  authController.changePassword
);

export default router;
