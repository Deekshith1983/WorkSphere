import type { AnnouncementRow } from "../db/types";
import { announcementRepository, userRepository } from "../repositories";
import { AppError } from "../utils/appError";
import type { SafeUser } from "../utils/auth";
import type {
  CreateAnnouncementInput,
  ListAnnouncementsQuery,
  MyAnnouncementsQuery,
} from "../validators/announcement.validator";
import { notificationService } from "./notification.service";

export interface AnnouncementResponse extends AnnouncementRow {
  sent_by_name: string | null;
  target_employee_name: string | null;
}

function formatAnnouncement(row: AnnouncementRow): AnnouncementResponse {
  const sender = userRepository.findById(row.sent_by);
  let targetName: string | null = null;
  if (row.target_type === "individual" && row.target_id != null) {
    targetName = userRepository.findById(row.target_id)?.name ?? null;
  }
  return {
    ...row,
    sent_by_name: sender?.name ?? null,
    target_employee_name: targetName,
  };
}

export const announcementService = {
  async createAnnouncement(adminId: number, input: CreateAnnouncementInput) {
    let targetId: number | null = null;

    if (input.target_type === "individual") {
      const targetUser = userRepository.findById(input.target_id!);
      if (!targetUser || targetUser.role !== "employee") {
        throw AppError.notFound("Target employee not found.", "EMPLOYEE_NOT_FOUND");
      }
      if (targetUser.is_active !== 1) {
        throw AppError.badRequest(
          "Cannot send an announcement to an inactive employee.",
          "EMPLOYEE_INACTIVE"
        );
      }
      targetId = targetUser.id;
    }

    // Save announcement first before attempting notification fan-out or FCM push
    const id = announcementRepository.create({
      sent_by: adminId,
      target_type: input.target_type,
      target_id: targetId,
      title: input.title,
      body: input.body,
    });

    const created = formatAnnouncement(announcementRepository.findById(id)!);

    let delivery = {
      notificationIds: [] as number[],
      pushAttempted: false,
      pushSent: 0,
      pushFailed: 0,
      staleTokensRemoved: 0,
    };

    try {
      delivery = await notificationService.notifyAnnouncement(id);
    } catch (error) {
      // Never lose the saved announcement if notification/push delivery fails
      console.error("Announcement notification delivery failed:", error);
    }

    return {
      announcement: created,
      notifications_created: delivery.notificationIds.length,
      push_attempted: delivery.pushAttempted,
      push_sent: delivery.pushSent,
      push_failed: delivery.pushFailed,
    };
  },

  listAnnouncements(query: ListAnnouncementsQuery) {
    const { items, total } = announcementRepository.findFiltered({
      search: query.search,
      targetType: query.target_type,
      fromDate: query.from_date,
      toDate: query.to_date,
      page: query.page,
      limit: query.limit,
    });

    return {
      items: items.map(formatAnnouncement),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  listMyAnnouncements(employeeId: number, query: MyAnnouncementsQuery) {
    const { items, total } = announcementRepository.findForEmployee(
      employeeId,
      query.page,
      query.limit
    );

    return {
      items: items.map(formatAnnouncement),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  getAnnouncementById(id: number, user: SafeUser): AnnouncementResponse {
    const row = announcementRepository.findById(id);
    if (!row) {
      throw AppError.notFound("Announcement not found.", "ANNOUNCEMENT_NOT_FOUND");
    }

    if (
      user.role !== "admin" &&
      row.target_type === "individual" &&
      row.target_id !== user.id
    ) {
      throw AppError.forbidden(
        "You do not have permission to view this announcement."
      );
    }

    return formatAnnouncement(row);
  },
};
