import { getFirebaseMessaging } from "../config/firebase";
import { runInTransaction } from "../db/transaction";
import type { NotificationRow } from "../db/types";
import {
  announcementRepository,
  notificationRepository,
  userRepository,
} from "../repositories";
import { AppError } from "../utils/appError";
import type { ListNotificationsQuery } from "../validators/notification.validator";

export interface NotificationPayload {
  type: string;
  title: string;
  body: string;
  relatedId?: number | null;
  announcementId?: number | null;
}

export interface NotificationDeliveryResult {
  notificationIds: number[];
  pushAttempted: boolean;
  pushSent: number;
  pushFailed: number;
  staleTokensRemoved: number;
}

export interface PublicNotification {
  id: number;
  user_id: number;
  announcement_id: number | null;
  type: string;
  title: string;
  body: string;
  related_id: number | null;
  is_read: boolean;
  created_at: string;
}

const INVALID_TOKEN_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

function toPublicNotification(row: NotificationRow): PublicNotification {
  return {
    ...row,
    is_read: row.is_read === 1,
  };
}

async function sendPushToUser(
  userId: number,
  notificationId: number | null,
  payload: NotificationPayload
): Promise<{
  pushAttempted: boolean;
  pushSent: number;
  pushFailed: number;
  staleTokensRemoved: number;
}> {
  const messaging = getFirebaseMessaging();
  if (!messaging) {
    return {
      pushAttempted: false,
      pushSent: 0,
      pushFailed: 0,
      staleTokensRemoved: 0,
    };
  }

  const tokenRows = notificationRepository.findDeviceTokensByUsers([userId]);
  const tokens = Array.from(new Set(tokenRows.map((row) => row.fcm_token)));
  if (tokens.length === 0) {
    return {
      pushAttempted: false,
      pushSent: 0,
      pushFailed: 0,
      staleTokensRemoved: 0,
    };
  }

  let pushSent = 0;
  let pushFailed = 0;
  let staleTokensRemoved = 0;

  try {
    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      android: {
        priority: "high",
        notification: {
          channelId: "worksphere_default",
          sound: "default",
        },
      },
      data: {
        type: payload.type,
        ...(notificationId != null ? { notification_id: String(notificationId) } : {}),
        ...(payload.relatedId != null ? { related_id: String(payload.relatedId) } : {}),
        ...(payload.announcementId != null
          ? { announcement_id: String(payload.announcementId) }
          : {}),
      },
    });

    pushSent = response.successCount;
    pushFailed = response.failureCount;

    response.responses.forEach((resp, idx) => {
      if (!resp.success && resp.error) {
        console.error(
          `FCM send failed for user ${userId} (token #${idx}):`,
          resp.error.code,
          resp.error.message
        );
        if (INVALID_TOKEN_CODES.has(resp.error.code)) {
          staleTokensRemoved += notificationRepository.deleteDeviceToken(tokens[idx]);
        }
      }
    });
  } catch (error) {
    console.error("FCM push delivery failed:", error);
    pushFailed = tokens.length;
  }

  return {
    pushAttempted: true,
    pushSent,
    pushFailed,
    staleTokensRemoved,
  };
}

export const notificationService = {
  // --- Device FCM token management ---
  registerDeviceToken(userId: number, fcmToken: string) {
    return notificationRepository.upsertDeviceToken(userId, fcmToken);
  },

  removeDeviceToken(userId: number, fcmToken: string): number {
    return notificationRepository.deleteDeviceTokenForUser(userId, fcmToken);
  },

  // --- Centralized notification creation & push delivery ---
  async notifyUsers(
    userIds: number[],
    payload: NotificationPayload
  ): Promise<NotificationDeliveryResult> {
    const uniqueUserIds = Array.from(new Set(userIds));
    if (uniqueUserIds.length === 0) {
      return {
        notificationIds: [],
        pushAttempted: false,
        pushSent: 0,
        pushFailed: 0,
        staleTokensRemoved: 0,
      };
    }

    // Save in-app notifications atomically first; push failure never rolls this back.
    const createdEntries = runInTransaction(() => {
      const entries: Array<{ userId: number; notificationId: number }> = [];
      for (const userId of uniqueUserIds) {
        if (
          payload.announcementId != null &&
          notificationRepository.existsForAnnouncement(userId, payload.announcementId)
        ) {
          continue;
        }

        const id = notificationRepository.create({
          user_id: userId,
          announcement_id: payload.announcementId ?? null,
          type: payload.type,
          title: payload.title,
          body: payload.body,
          related_id: payload.relatedId ?? null,
        });
        entries.push({ userId, notificationId: id });
      }
      return entries;
    });

    const pushResults = await Promise.all(
      createdEntries.map((entry) =>
        sendPushToUser(entry.userId, entry.notificationId, payload)
      )
    );

    const pushAttempted = pushResults.some((r) => r.pushAttempted);
    const pushSent = pushResults.reduce((sum, r) => sum + r.pushSent, 0);
    const pushFailed = pushResults.reduce((sum, r) => sum + r.pushFailed, 0);
    const staleTokensRemoved = pushResults.reduce(
      (sum, r) => sum + r.staleTokensRemoved,
      0
    );

    return {
      notificationIds: createdEntries.map((e) => e.notificationId),
      pushAttempted,
      pushSent,
      pushFailed,
      staleTokensRemoved,
    };
  },

  async notifyUser(
    userId: number,
    payload: NotificationPayload
  ): Promise<NotificationDeliveryResult> {
    return this.notifyUsers([userId], payload);
  },

  async notifyAdmins(
    payload: NotificationPayload
  ): Promise<NotificationDeliveryResult> {
    const admins = userRepository.findAll({ role: "admin", is_active: 1 });
    return this.notifyUsers(
      admins.map((u) => u.id),
      payload
    );
  },

  async notifyAllActiveEmployees(
    payload: NotificationPayload
  ): Promise<NotificationDeliveryResult> {
    const employees = userRepository.findAll({ role: "employee", is_active: 1 });
    return this.notifyUsers(
      employees.map((u) => u.id),
      payload
    );
  },

  async notifyAnnouncement(
    announcementId: number
  ): Promise<NotificationDeliveryResult> {
    const announcement = announcementRepository.findById(announcementId);
    if (!announcement) {
      throw AppError.notFound("Announcement not found.", "ANNOUNCEMENT_NOT_FOUND");
    }

    const payload: NotificationPayload = {
      type: "announcement",
      title: announcement.title,
      body: announcement.body,
      relatedId: announcement.id,
      announcementId: announcement.id,
    };

    if (announcement.target_type === "individual" && announcement.target_id != null) {
      return this.notifyUser(announcement.target_id, payload);
    }

    return this.notifyAllActiveEmployees(payload);
  },

  /**
   * Safe fire-and-forget wrapper for internal module triggers (tasks, issues).
   * Ensures a notification failure never fails an already-committed business write.
   */
  dispatchSafely(promise: Promise<unknown>): void {
    promise.catch((error) => {
      console.error("Background notification dispatch failed:", error);
    });
  },

  // --- In-app notification management ---
  listNotifications(
    userId: number,
    query: ListNotificationsQuery,
    unreadOnly = false
  ) {
    const { items, total, unreadCount } = notificationRepository.findFiltered({
      userId,
      unreadOnly,
      type: query.type,
      page: query.page,
      limit: query.limit,
    });

    return {
      items: items.map(toPublicNotification),
      unread_count: unreadCount,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  getNotificationById(userId: number, notificationId: number): PublicNotification {
    const row = notificationRepository.findById(notificationId);
    if (!row) {
      throw AppError.notFound("Notification not found.", "NOTIFICATION_NOT_FOUND");
    }
    if (row.user_id !== userId) {
      throw AppError.forbidden("You do not have permission to access this notification.");
    }
    return toPublicNotification(row);
  },

  markAsRead(userId: number, notificationId: number): PublicNotification {
    const row = notificationRepository.findById(notificationId);
    if (!row) {
      throw AppError.notFound("Notification not found.", "NOTIFICATION_NOT_FOUND");
    }
    if (row.user_id !== userId) {
      throw AppError.forbidden("You do not have permission to modify this notification.");
    }
    if (row.is_read === 0) {
      notificationRepository.markAsRead(notificationId);
    }
    return toPublicNotification(notificationRepository.findById(notificationId)!);
  },

  markAllAsRead(userId: number): { updated: number } {
    const updated = notificationRepository.markAllAsRead(userId);
    return { updated };
  },
};
