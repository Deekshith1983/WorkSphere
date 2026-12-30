import { useCallback, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";

import {
  announcementService,
  type AnnouncementItem,
} from "../../../services/announcementService";
import { isApiError } from "../../../services/apiError";
import {
  attendanceService,
  type TodayAttendanceResponse,
} from "../../../services/attendanceService";
import {
  notificationService,
  type NotificationItem,
} from "../../../services/notificationService";
import { taskService, type MyTaskItem } from "../../../services/taskService";
import type { SectionState, TaskCounts } from "../types/dashboard.types";

const STALE_AFTER_MS = 15_000;
const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;
const CLOSED_STATUSES = new Set([
  "submitted",
  "approved",
  "completed",
  "resolved",
  "closed",
]);

function extractErrorMessage(err: unknown): string {
  if (isApiError(err)) return err.message;
  return "Unable to load this section.";
}

export function useDashboardData() {
  const [attendance, setAttendance] = useState<
    SectionState<TodayAttendanceResponse | null>
  >({ data: null, loading: true, error: null });

  const [tasks, setTasks] = useState<SectionState<MyTaskItem[]>>({
    data: [],
    loading: true,
    error: null,
  });

  const [notifications, setNotifications] = useState<
    SectionState<{ items: NotificationItem[]; unreadCount: number }>
  >({ data: { items: [], unreadCount: 0 }, loading: true, error: null });

  const [announcements, setAnnouncements] = useState<
    SectionState<AnnouncementItem[]>
  >({ data: [], loading: true, error: null });

  const [refreshing, setRefreshing] = useState(false);
  const lastFetchedAtRef = useRef<number>(0);

  const fetchAttendance = useCallback(async () => {
    setAttendance((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await attendanceService.getToday();
      setAttendance({ data: res.data, loading: false, error: null });
    } catch (err) {
      setAttendance((prev) => ({
        ...prev,
        loading: false,
        error: extractErrorMessage(err),
      }));
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    setTasks((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await taskService.getMyTasks({ page: 1, limit: 100 });
      setTasks({ data: res.data.items, loading: false, error: null });
    } catch (err) {
      setTasks((prev) => ({
        ...prev,
        loading: false,
        error: extractErrorMessage(err),
      }));
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    setNotifications((prev) => ({ ...prev, loading: true, error: null }));
    try {
      // Single request returns both recent items and total unread_count
      const res = await notificationService.list({ page: 1, limit: 3 });
      setNotifications({
        data: {
          items: res.data.items,
          unreadCount: res.data.unread_count,
        },
        loading: false,
        error: null,
      });
    } catch (err) {
      setNotifications((prev) => ({
        ...prev,
        loading: false,
        error: extractErrorMessage(err),
      }));
    }
  }, []);

  const fetchAnnouncements = useCallback(async () => {
    setAnnouncements((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await announcementService.getMyAnnouncements({
        page: 1,
        limit: 3,
      });
      setAnnouncements({ data: res.data.items, loading: false, error: null });
    } catch (err) {
      setAnnouncements((prev) => ({
        ...prev,
        loading: false,
        error: extractErrorMessage(err),
      }));
    }
  }, []);

  const fetchAll = useCallback(
    async (isPullRefresh = false) => {
      if (isPullRefresh) setRefreshing(true);

      await Promise.allSettled([
        fetchAttendance(),
        fetchTasks(),
        fetchNotifications(),
        fetchAnnouncements(),
      ]);

      lastFetchedAtRef.current = Date.now();
      if (isPullRefresh) setRefreshing(false);
    },
    [fetchAttendance, fetchTasks, fetchNotifications, fetchAnnouncements]
  );

  // Refresh when returning to Home, throttled so quick tab switches avoid unnecessary calls
  useFocusEffect(
    useCallback(() => {
      if (Date.now() - lastFetchedAtRef.current >= STALE_AFTER_MS) {
        void fetchAll(false);
      }
    }, [fetchAll])
  );

  // Task summary counts strictly following backend statuses & is_overdue flag
  const taskCounts: TaskCounts = useMemo(() => {
    const taskOnly = tasks.data.filter((item) => item.item_type === "task");
    const counts: TaskCounts = {
      assigned: 0,
      accepted: 0,
      in_progress: 0,
      submitted: 0,
      overdue: 0,
      total: taskOnly.length,
    };

    for (const t of taskOnly) {
      if (t.status === "assigned") counts.assigned += 1;
      else if (t.status === "accepted") counts.accepted += 1;
      else if (t.status === "in_progress") counts.in_progress += 1;
      else if (t.status === "submitted") counts.submitted += 1;

      // Backend already excludes submitted and approved tasks from is_overdue
      if (t.is_overdue && t.status !== "submitted" && t.status !== "approved") {
        counts.overdue += 1;
      }
    }

    return counts;
  }, [tasks.data]);

  // Top 3 longest-overdue tasks (oldest expiry time first)
  const overdueTasks: MyTaskItem[] = useMemo(() => {
    return tasks.data
      .filter(
        (item) =>
          !CLOSED_STATUSES.has(item.status) && Boolean(item.is_overdue)
      )
      .sort((a, b) => {
        const aTime = a.due_at
          ? new Date(a.due_at).getTime()
          : Number.POSITIVE_INFINITY;
        const bTime = b.due_at
          ? new Date(b.due_at).getTime()
          : Number.POSITIVE_INFINITY;
        return aTime - bTime;
      })
      .slice(0, 3);
  }, [tasks.data]);

  // Tasks due in less than 2 days (excluding overdue & closed tasks)
  const upcomingDeadlines: MyTaskItem[] = useMemo(() => {
    const now = Date.now();
    const twoDaysFromNow = now + TWO_DAYS_MS;

    return tasks.data
      .filter((item) => {
        if (
          CLOSED_STATUSES.has(item.status) ||
          item.is_overdue ||
          !item.due_at
        ) {
          return false;
        }
        const dueTime = new Date(item.due_at).getTime();
        if (Number.isNaN(dueTime)) return false;
        return dueTime >= now && dueTime < twoDaysFromNow;
      })
      .sort((a, b) => {
        const aTime = new Date(a.due_at!).getTime();
        const bTime = new Date(b.due_at!).getTime();
        return aTime - bTime;
      });
  }, [tasks.data]);

  // Primary task highlighted inside the signature ink hero card
  const heroTask: MyTaskItem | null = useMemo(() => {
    const inProgress = tasks.data.find(
      (i) => i.item_type === "task" && i.status === "in_progress"
    );
    if (inProgress) return inProgress;
    return upcomingDeadlines[0] ?? overdueTasks[0] ?? null;
  }, [tasks.data, upcomingDeadlines, overdueTasks]);

  return {
    attendance,
    tasks,
    notifications,
    announcements,
    taskCounts,
    overdueTasks,
    upcomingDeadlines,
    heroTask,
    refreshing,
    refreshAll: () => fetchAll(true),
    retryAttendance: fetchAttendance,
    retryTasks: fetchTasks,
    retryNotifications: fetchNotifications,
    retryAnnouncements: fetchAnnouncements,
  };
}
