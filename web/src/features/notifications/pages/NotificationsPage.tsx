import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Bell,
  CheckCheck,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../../components/feedback/Feedback";
import { Select } from "../../../components/forms/FormControls";
import { PageHeader } from "../../../components/navigation/PageHeader";
import { Pagination } from "../../../components/table/Pagination";
import { Button } from "../../../components/ui/Button";
import { normalizeApiError } from "../../../services/apiError";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
} from "../hooks/useNotifications";
import type { AdminNotification } from "../types/notification.types";
import {
  formatNotificationTime,
  getNotificationRoute,
  getNotificationTypeMeta,
} from "../utils/notificationUtils";
import styles from "./NotificationsPage.module.css";

type ReadFilter = "all" | "unread" | "read";

export function NotificationsPage() {
  const navigate = useNavigate();
  const [readFilter, setReadFilter] = useState<ReadFilter>("all");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const listQuery = useNotificationsList(
    {
      type: typeFilter || undefined,
      page,
      limit: 20,
    },
    readFilter === "unread"
  );

  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const unreadCount = listQuery.data?.data.unread_count ?? 0;
  const pagination = listQuery.data?.data.pagination;

  const displayedItems = useMemo(() => {
    const items = listQuery.data?.data.items ?? [];
    if (readFilter === "read") {
      return items.filter((n) => n.is_read);
    }
    return items;
  }, [listQuery.data, readFilter]);

  const handleMarkRead = (item: AdminNotification) => {
    if (item.is_read) return;
    markReadMutation.mutate(item.id, {
      onError: (err) => toast.error(normalizeApiError(err).message),
    });
  };

  const handleMarkAllRead = () => {
    markAllMutation.mutate(undefined, {
      onSuccess: () => toast.success("All notifications marked as read."),
      onError: (err) => toast.error(normalizeApiError(err).message),
    });
  };

  const handleOpenRelated = (item: AdminNotification) => {
    const route = getNotificationRoute(item);
    if (!route) return;
    if (!item.is_read) {
      markReadMutation.mutate(item.id);
    }
    navigate(route);
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Notifications"
        description={
          unreadCount > 0
            ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
            : "All caught up with Admin alerts"
        }
        actions={
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw size={14} />}
              onClick={() => void listQuery.refetch()}
              loading={listQuery.isFetching && !listQuery.isLoading}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<CheckCheck size={14} />}
              disabled={unreadCount === 0}
              loading={markAllMutation.isPending}
              onClick={handleMarkAllRead}
            >
              Mark all read
            </Button>
          </div>
        }
      />

      <div className={styles.filterCard}>
        <div className={styles.pills} role="group" aria-label="Read status">
          {(
            [
              { key: "all", label: "All" },
              { key: "unread", label: `Unread (${unreadCount})` },
              { key: "read", label: "Read" },
            ] as const
          ).map((pill) => (
            <button
              key={pill.key}
              type="button"
              className={[
                styles.pillBtn,
                readFilter === pill.key ? styles.pillBtnActive : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => {
                setReadFilter(pill.key);
                setPage(1);
              }}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className={styles.filterControls}>
          <div className={styles.typeSelect}>
            <Select
              aria-label="Filter by notification type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "All notification types" },
                { value: "issue_reported", label: "Issue Reported" },
                { value: "task_submitted", label: "Task Submitted" },
                { value: "rejection_requested", label: "Rejection Requested" },
              ]}
            />
          </div>
        </div>
      </div>

      <section className={styles.listCard}>
        {listQuery.isLoading ? (
          <div className={styles.loadingWrap}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} style={{ display: "grid", gap: "8px" }}>
                <Skeleton height={16} width="35%" />
                <Skeleton height={14} width="80%" />
              </div>
            ))}
          </div>
        ) : listQuery.isError ? (
          <div style={{ padding: "24px" }}>
            <ErrorState
              title="Failed to load notifications"
              message={normalizeApiError(listQuery.error).message}
              onRetry={() => void listQuery.refetch()}
            />
          </div>
        ) : displayedItems.length === 0 ? (
          <div style={{ padding: "32px 24px" }}>
            <EmptyState
              icon={<Bell size={24} />}
              title={
                readFilter === "unread"
                  ? "No unread notifications"
                  : "No notifications found"
              }
              description="Admin alerts such as reported issues, work submissions, and rejection requests appear here."
            />
          </div>
        ) : (
          <div>
            {displayedItems.map((item) => {
              const meta = getNotificationTypeMeta(item.type);
              const route = getNotificationRoute(item);
              return (
                <div
                  key={item.id}
                  className={[
                    styles.item,
                    !item.is_read ? styles.itemUnread : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <div className={styles.itemMain}>
                    <div className={styles.itemTop}>
                      {!item.is_read && (
                        <span
                          className={styles.unreadDot}
                          aria-label="Unread"
                        />
                      )}
                      <span
                        className={styles.typeBadge}
                        style={{
                          backgroundColor: meta.bg,
                          color: meta.color,
                        }}
                      >
                        {meta.label}
                      </span>
                      <span className={styles.time}>
                        {formatNotificationTime(item.created_at, nowMs)}
                      </span>
                    </div>
                    <h3
                      className={[
                        styles.title,
                        item.is_read ? styles.titleRead : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {item.title}
                    </h3>
                    <p className={styles.body}>{item.body}</p>
                  </div>

                  <div className={styles.itemActions}>
                    {route && (
                      <Button
                        variant="outline"
                        size="sm"
                        rightIcon={<ExternalLink size={13} />}
                        onClick={() => handleOpenRelated(item)}
                      >
                        Open
                      </Button>
                    )}
                    {!item.is_read && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleMarkRead(item)}
                        disabled={markReadMutation.isPending}
                      >
                        Mark read
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {pagination && pagination.total > 0 && readFilter !== "read" && (
          <div className={styles.paginationWrap}>
            <Pagination
              page={pagination.page}
              totalPages={pagination.total_pages}
              totalItems={pagination.total}
              onPageChange={(next) => setPage(next)}
            />
          </div>
        )}
      </section>
    </div>
  );
}
