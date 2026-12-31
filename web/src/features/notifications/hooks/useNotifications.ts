import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { notificationService } from "../services/notificationService";
import type { NotificationListParams } from "../types/notification.types";

export const notificationKeys = {
  all: ["notifications"] as const,
  list: (params: NotificationListParams, unreadOnly = false) =>
    ["notifications", unreadOnly ? "unread" : "list", params] as const,
  unreadCount: ["notifications", "unread-count"] as const,
  detail: (id: number) => ["notifications", "detail", id] as const,
};

export function useNotificationsList(
  params: NotificationListParams,
  unreadOnly = false
) {
  return useQuery({
    queryKey: notificationKeys.list(params, unreadOnly),
    queryFn: () =>
      unreadOnly
        ? notificationService.listUnread(params)
        : notificationService.list(params),
    staleTime: 15_000,
  });
}

export function useUnreadNotificationsCount() {
  return useQuery({
    queryKey: notificationKeys.unreadCount,
    queryFn: () => notificationService.listUnread({ page: 1, limit: 5 }),
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => notificationService.markAsRead(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}
