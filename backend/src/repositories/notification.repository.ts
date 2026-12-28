import { mapSqliteError } from "../db/errors";
import {
  deleteById,
  exists,
  findMany,
  findOne,
  insertRow,
  updateById,
} from "../db/queryHelpers";
import { getStatement } from "../db/statements";
import type { DeviceTokenRow, NotificationRow } from "../db/types";

const NOTIFICATIONS_TABLE = "notifications";
const DEVICE_TOKENS_TABLE = "device_tokens";

export interface NotificationFilter {
  userId: number;
  unreadOnly?: boolean;
  type?: string;
  page: number;
  limit: number;
}

export const notificationRepository = {
  create(
    data: Omit<NotificationRow, "id" | "is_read" | "created_at"> & { is_read?: number }
  ): number {
    return insertRow(NOTIFICATIONS_TABLE, {
      ...data,
      is_read: data.is_read ?? 0,
    });
  },

  findById(id: number): NotificationRow | undefined {
    return findOne<NotificationRow>(NOTIFICATIONS_TABLE, { id });
  },

  findByUser(userId: number): NotificationRow[] {
    return findMany<NotificationRow>(NOTIFICATIONS_TABLE, {
      where: { user_id: userId },
      orderBy: { column: "created_at", direction: "DESC" },
    });
  },

  findFiltered(filter: NotificationFilter): {
    items: NotificationRow[];
    total: number;
    unreadCount: number;
  } {
    const conditions: string[] = ["user_id = ?"];
    const params: Array<string | number> = [filter.userId];

    if (filter.unreadOnly) {
      conditions.push("is_read = 0");
    }

    if (filter.type) {
      conditions.push("type = ?");
      params.push(filter.type);
    }

    const whereSql = `WHERE ${conditions.join(" AND ")}`;
    const offset = (filter.page - 1) * filter.limit;

    try {
      const countRow = getStatement(
        `SELECT COUNT(*) AS total FROM ${NOTIFICATIONS_TABLE} ${whereSql}`
      ).get(...params) as { total: number };

      const unreadRow = getStatement(
        `SELECT COUNT(*) AS unread FROM ${NOTIFICATIONS_TABLE} WHERE user_id = ? AND is_read = 0`
      ).get(filter.userId) as { unread: number };

      const items = getStatement(
        `SELECT * FROM ${NOTIFICATIONS_TABLE} ${whereSql} ORDER BY datetime(created_at) DESC, id DESC LIMIT ? OFFSET ?`
      ).all(...params, filter.limit, offset) as NotificationRow[];

      return { items, total: countRow.total, unreadCount: unreadRow.unread };
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  existsForAnnouncement(userId: number, announcementId: number): boolean {
    return exists(NOTIFICATIONS_TABLE, {
      user_id: userId,
      announcement_id: announcementId,
    });
  },

  markAsRead(id: number): number {
    return updateById(NOTIFICATIONS_TABLE, id, { is_read: 1 });
  },

  markAllAsRead(userId: number): number {
    try {
      return getStatement(
        `UPDATE ${NOTIFICATIONS_TABLE} SET is_read = 1 WHERE user_id = ? AND is_read = 0`
      ).run(userId).changes;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  deleteById(id: number): number {
    return deleteById(NOTIFICATIONS_TABLE, id);
  },

  saveDeviceToken(userId: number, fcmToken: string): number {
    return insertRow(DEVICE_TOKENS_TABLE, {
      user_id: userId,
      fcm_token: fcmToken,
    });
  },

  upsertDeviceToken(userId: number, fcmToken: string): DeviceTokenRow {
    try {
      const existing = findOne<DeviceTokenRow>(DEVICE_TOKENS_TABLE, {
        fcm_token: fcmToken,
      });

      if (existing) {
        if (existing.user_id !== userId) {
          updateById(DEVICE_TOKENS_TABLE, existing.id, { user_id: userId });
        }
        return findOne<DeviceTokenRow>(DEVICE_TOKENS_TABLE, { id: existing.id })!;
      }

      const id = insertRow(DEVICE_TOKENS_TABLE, {
        user_id: userId,
        fcm_token: fcmToken,
      });
      return findOne<DeviceTokenRow>(DEVICE_TOKENS_TABLE, { id })!;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  findDeviceTokensByUser(userId: number): DeviceTokenRow[] {
    return findMany<DeviceTokenRow>(DEVICE_TOKENS_TABLE, {
      where: { user_id: userId },
    });
  },

  findDeviceTokensByUsers(userIds: number[]): DeviceTokenRow[] {
    if (userIds.length === 0) return [];
    const placeholders = userIds.map(() => "?").join(", ");
    try {
      return getStatement(
        `SELECT * FROM ${DEVICE_TOKENS_TABLE} WHERE user_id IN (${placeholders})`
      ).all(...userIds) as DeviceTokenRow[];
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  deleteDeviceToken(fcmToken: string): number {
    try {
      return getStatement(
        `DELETE FROM ${DEVICE_TOKENS_TABLE} WHERE fcm_token = ?`
      ).run(fcmToken).changes;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  deleteDeviceTokenForUser(userId: number, fcmToken: string): number {
    try {
      return getStatement(
        `DELETE FROM ${DEVICE_TOKENS_TABLE} WHERE user_id = ? AND fcm_token = ?`
      ).run(userId, fcmToken).changes;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  deleteAllDeviceTokensForUser(userId: number): number {
    try {
      return getStatement(
        `DELETE FROM ${DEVICE_TOKENS_TABLE} WHERE user_id = ?`
      ).run(userId).changes;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },
};
