import { mapSqliteError } from "../db/errors";
import {
  deleteById,
  findMany,
  findOne,
  insertRow,
  updateById,
} from "../db/queryHelpers";
import { getStatement } from "../db/statements";
import type { DeviceTokenRow, NotificationRow } from "../db/types";

const NOTIFICATIONS_TABLE = "notifications";
const DEVICE_TOKENS_TABLE = "device_tokens";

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

  markAsRead(id: number): number {
    return updateById(NOTIFICATIONS_TABLE, id, { is_read: 1 });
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

  findDeviceTokensByUser(userId: number): DeviceTokenRow[] {
    return findMany<DeviceTokenRow>(DEVICE_TOKENS_TABLE, {
      where: { user_id: userId },
    });
  },

  deleteDeviceToken(fcmToken: string): number {
    try {
      const stmt = getStatement(
        `DELETE FROM ${DEVICE_TOKENS_TABLE} WHERE fcm_token = ?`
      );
      return stmt.run(fcmToken).changes;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  deleteAllDeviceTokensForUser(userId: number): number {
    try {
      const stmt = getStatement(
        `DELETE FROM ${DEVICE_TOKENS_TABLE} WHERE user_id = ?`
      );
      return stmt.run(userId).changes;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },
};
