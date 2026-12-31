import { create } from "zustand";

import { isApiError } from "../services/apiError";
import {
  notificationService,
  type NotificationItem,
} from "../services/notificationService";
import {
  dismissAllPresentedNotifications,
  dismissPresentedNotificationById,
  dismissPresentedNotificationsByIds,
} from "../services/pushNotificationService";

interface NotificationState {
  items: NotificationItem[];
  unreadCount: number;
  loading: boolean;
  error: string | null;

  fetchNotifications: (limit?: number) => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clear: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  items: [],
  unreadCount: 0,
  loading: false,
  error: null,

  fetchNotifications: async (limit = 50) => {
    set({ loading: true, error: null });
    try {
      const res = await notificationService.list({ page: 1, limit });
      set({
        items: res.data.items,
        unreadCount: res.data.unread_count,
        loading: false,
        error: null,
      });

      // Keep the OS status bar / notification tray synchronized with backend read state
      if (res.data.unread_count === 0) {
        void dismissAllPresentedNotifications();
      } else {
        const readIds = res.data.items
          .filter((n) => n.is_read)
          .map((n) => n.id);
        if (readIds.length > 0) {
          void dismissPresentedNotificationsByIds(readIds);
        }
      }
    } catch (err) {
      set({
        loading: false,
        error: isApiError(err)
          ? err.message
          : "Unable to load notifications right now.",
      });
    }
  },

  refreshUnreadCount: async () => {
    try {
      const res = await notificationService.listUnread({ page: 1, limit: 1 });
      set({ unreadCount: res.data.unread_count });
      if (res.data.unread_count === 0) {
        void dismissAllPresentedNotifications();
      }
    } catch {
      // Non-blocking background count sync
    }
  },

  markAsRead: async (id: number) => {
    const existing = get().items.find((n) => n.id === id);
    if (existing?.is_read) {
      void dismissPresentedNotificationById(id);
      return;
    }

    try {
      await notificationService.markAsRead(id);
      void dismissPresentedNotificationById(id);
      set((state) => {
        const updatedItems = state.items.map((n) =>
          n.id === id ? { ...n, is_read: true } : n
        );
        const wasUnread = state.items.some((n) => n.id === id && !n.is_read);
        return {
          items: updatedItems,
          unreadCount: wasUnread
            ? Math.max(0, state.unreadCount - 1)
            : state.unreadCount,
        };
      });
    } catch {
      // Keep UI consistent with backend on next refresh
    }
  },

  markAllAsRead: async () => {
    try {
      await notificationService.markAllAsRead();
      void dismissAllPresentedNotifications();
      set((state) => ({
        items: state.items.map((n) => ({ ...n, is_read: true })),
        unreadCount: 0,
      }));
    } catch {
      // Leave state unchanged if request fails
    }
  },

  clear: () =>
    set({
      items: [],
      unreadCount: 0,
      loading: false,
      error: null,
    }),
}));
