import type { Ionicons } from "@expo/vector-icons";

export interface SectionState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

export interface TaskCounts {
  assigned: number;
  accepted: number;
  in_progress: number;
  submitted: number;
  overdue: number;
  total: number;
}

export interface PendingActivity {
  id: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: "danger" | "warning" | "info" | "teal";
  action:
    | { type: "attendance"; screen: "CheckIn" | "CheckOut" }
    | { type: "tasks"; statusFilter?: string; overdueOnly?: boolean }
    | { type: "taskDetails"; taskId: number; itemType: "task" | "issue" };
}
