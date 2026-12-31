import { Router } from "express";

import { authController } from "../controllers/auth.controller";
import { authenticateAllowPasswordChange } from "../middleware/auth";
import { createRateLimiter } from "../middleware/rateLimit";
import { validateRequest } from "../middleware/validate";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  updateMeSchema,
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

router.post("/logout", authenticateAllowPasswordChange, authController.logout);

router.get("/me", authenticateAllowPasswordChange, authController.me);

router.put(
  "/me",
  authenticateAllowPasswordChange,
  validateRequest({ body: updateMeSchema }),
  authController.updateMe
);

router.post(
  "/change-password",
  authenticateAllowPasswordChange,
  validateRequest({ body: changePasswordSchema }),
  authController.changePassword
);

router.post(
  "/forgot-password",
  loginRateLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  authController.forgotPassword
);

router.post(
  "/reset-password",
  loginRateLimiter,
  validateRequest({ body: resetPasswordSchema }),
  authController.resetPassword
);

export default router;
