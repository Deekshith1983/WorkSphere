import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
  useUnreadNotificationsCount,
} from "../hooks/useNotifications";
import type { AdminNotification } from "../types/notification.types";
import {
  formatNotificationTime,
  getNotificationRoute,
} from "../utils/notificationUtils";
import styles from "./NotificationBellPopover.module.css";

export function NotificationBellPopover() {
  const navigate = useNavigate();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const unreadQuery = useUnreadNotificationsCount();
  const recentQuery = useNotificationsList({ page: 1, limit: 6 }, false);
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const unreadCount =
    unreadQuery.data?.data.unread_count ??
    recentQuery.data?.data.unread_count ??
    0;
  const recentItems = recentQuery.data?.data.items ?? [];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleItemClick = (item: AdminNotification) => {
    if (!item.is_read) {
      markRead.mutate(item.id);
    }
    const route = getNotificationRoute(item);
    setOpen(false);
    if (route) {
      navigate(route);
    } else {
      navigate("/notifications");
    }
  };

  return (
    <div ref={wrapRef} className={styles.wrap}>
      <button
        type="button"
        className={styles.bellBtn}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className={styles.badgeCount}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className={styles.popover}
          role="dialog"
          aria-label="Recent notifications"
        >
          <div className={styles.popHeader}>
            <span className={styles.popTitle}>
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
            </span>
            <button
              type="button"
              className={styles.markAllBtn}
              disabled={unreadCount === 0 || markAll.isPending}
              onClick={() => markAll.mutate()}
            >
              <CheckCheck size={13} />
              Mark all read
            </button>
          </div>

          <div className={styles.list}>
            {recentQuery.isLoading ? (
              <div className={styles.empty}>Loading notifications...</div>
            ) : recentItems.length === 0 ? (
              <div className={styles.empty}>You are all caught up.</div>
            ) : (
              recentItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={[
                    styles.row,
                    !item.is_read ? styles.rowUnread : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => handleItemClick(item)}
                >
                  <div className={styles.rowTop}>
                    <span className={styles.rowTitle}>{item.title}</span>
                    <span className={styles.rowTime}>
                      {formatNotificationTime(item.created_at)}
                    </span>
                  </div>
                  <span className={styles.rowBody}>{item.body}</span>
                </button>
              ))
            )}
          </div>

          <div className={styles.popFooter}>
            <button
              type="button"
              className={styles.viewAllBtn}
              onClick={() => {
                setOpen(false);
                navigate("/notifications");
              }}
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
