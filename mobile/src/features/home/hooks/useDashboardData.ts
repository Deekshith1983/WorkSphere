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
import type {
  PendingActivity,
  SectionState,
  TaskCounts,
} from "../types/dashboard.types";

const STALE_AFTER_MS = 15_000;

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

  // Nearest upcoming deadlines requiring employee attention (max 3)
  const upcomingDeadlines: MyTaskItem[] = useMemo(() => {
    const closedStatuses = new Set(["submitted", "approved", "completed", "resolved", "closed"]);
    return tasks.data
      .filter((item) => !closedStatuses.has(item.status) && Boolean(item.due_at))
      .sort((a, b) => {
        const aTime = new Date(a.due_at!).getTime();
        const bTime = new Date(b.due_at!).getTime();
        return aTime - bTime;
      })
      .slice(0, 3);
  }, [tasks.data]);

  // Primary task highlighted inside the signature ink hero card
  const heroTask: MyTaskItem | null = useMemo(() => {
    const inProgress = tasks.data.find(
      (i) => i.item_type === "task" && i.status === "in_progress"
    );
    if (inProgress) return inProgress;
    return upcomingDeadlines[0] ?? null;
  }, [tasks.data, upcomingDeadlines]);

  // Concise pending action highlights (never duplicates the full task list)
  const pendingActivities: PendingActivity[] = useMemo(() => {
    const list: PendingActivity[] = [];
    const att = attendance.data;

    if (att) {
      if (att.attendance_required && !att.record?.check_in_time) {
        list.push({
          id: "att-checkin",
          title: "Check-in pending",
          subtitle: "Attendance is required for today's active work.",
          icon: "log-in-outline",
          tone: "warning",
          action: { type: "attendance", screen: "CheckIn" },
        });
      } else if (att.record?.check_in_time && !att.record?.check_out_time) {
        list.push({
          id: "att-checkout",
          title: "Check-out pending",
          subtitle: "Don't forget to check out at the end of your shift.",
          icon: "log-out-outline",
          tone: "info",
          action: { type: "attendance", screen: "CheckOut" },
        });
      }
    }

    if (taskCounts.assigned > 0) {
      list.push({
        id: "tasks-accept",
        title: `${taskCounts.assigned} ${taskCounts.assigned === 1 ? "task" : "tasks"} waiting for acceptance`,
        subtitle: "Review and accept your new assignments.",
        icon: "hand-right-outline",
        tone: "info",
        action: { type: "tasks", statusFilter: "assigned" },
      });
    }

    if (taskCounts.overdue > 0) {
      list.push({
        id: "tasks-overdue",
        title: `${taskCounts.overdue} overdue ${taskCounts.overdue === 1 ? "task" : "tasks"}`,
        subtitle: "Past deadline and not yet submitted.",
        icon: "alert-circle-outline",
        tone: "danger",
        action: { type: "tasks", overdueOnly: true },
      });
    }

    if (taskCounts.in_progress > 0) {
      list.push({
        id: "tasks-submit",
        title: `${taskCounts.in_progress} in-progress ${taskCounts.in_progress === 1 ? "task" : "tasks"}`,
        subtitle: "Add progress notes or submit completed work.",
        icon: "cloud-upload-outline",
        tone: "teal",
        action: { type: "tasks", statusFilter: "in_progress" },
      });
    }

    const assignedIssues = tasks.data.filter(
      (i) =>
        i.item_type === "issue" &&
        i.status !== "completed" &&
        i.status !== "resolved" &&
        i.status !== "closed"
    );
    if (assignedIssues.length > 0) {
      list.push({
        id: "issues-assigned",
        title: `${assignedIssues.length} assigned ${assignedIssues.length === 1 ? "issue" : "issues"}`,
        subtitle: "Issues needing your attention in My Tasks.",
        icon: "warning-outline",
        tone: "warning",
        action: { type: "tasks" },
      });
    }

    return list.slice(0, 4);
  }, [attendance.data, taskCounts, tasks.data]);

  return {
    attendance,
    tasks,
    notifications,
    announcements,
    taskCounts,
    upcomingDeadlines,
    heroTask,
    pendingActivities,
    refreshing,
    refreshAll: () => fetchAll(true),
    retryAttendance: fetchAttendance,
    retryTasks: fetchTasks,
    retryNotifications: fetchNotifications,
    retryAnnouncements: fetchAnnouncements,
  };
}
