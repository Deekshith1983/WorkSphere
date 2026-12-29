import type { Request, Response } from "express";

import { authService } from "../services/auth.service";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import type { ChangePasswordInput, LoginInput } from "../validators/auth.validator";

export const authController = {
  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body as LoginInput);
    sendSuccess(res, result, "Login successful.");
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    authService.logout(req.tokenJti);
    sendSuccess(res, null, "Logged out successfully.");
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    const profile = authService.getProfile(req.user!.id);
    sendSuccess(res, profile, "Profile retrieved successfully.");
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.changePassword(
      req.user!.id,
      req.tokenJti,
      req.body as ChangePasswordInput
    );
    const message = result.access_token
      ? "Password updated successfully. Welcome to WorkSphere."
      : "Password changed successfully. Please log in again.";
    sendSuccess(res, result, message);
  }),
};
