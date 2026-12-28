import type { Request, Response } from "express";

import { announcementService } from "../services/announcement.service";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import type {
  CreateAnnouncementInput,
  ListAnnouncementsQuery,
  MyAnnouncementsQuery,
} from "../validators/announcement.validator";

export const announcementController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const result = await announcementService.createAnnouncement(
      req.user!.id,
      req.body as CreateAnnouncementInput
    );
    sendSuccess(res, result, "Announcement published successfully.", 201);
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const result = announcementService.listAnnouncements(
      req.query as unknown as ListAnnouncementsQuery
    );
    sendSuccess(res, result, "Announcements retrieved successfully.");
  }),

  myAnnouncements: asyncHandler(async (req: Request, res: Response) => {
    const result = announcementService.listMyAnnouncements(
      req.user!.id,
      req.query as unknown as MyAnnouncementsQuery
    );
    sendSuccess(res, result, "Your announcements retrieved successfully.");
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const announcement = announcementService.getAnnouncementById(
      Number(req.params.id),
      req.user!
    );
    sendSuccess(res, announcement, "Announcement retrieved successfully.");
  }),
};
