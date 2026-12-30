import {
  BarChart3,
  CalendarCheck2,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  Megaphone,
  Settings,
  Users,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react";

export interface NavItemConfig {
  key: string;
  label: string;
  path: string;
  icon: LucideIcon;
  description: string;
}

export interface NavGroupConfig {
  label: string;
  items: NavItemConfig[];
}

export const ADMIN_NAV_GROUPS: NavGroupConfig[] = [
  {
    label: "Overview",
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        path: "/dashboard",
        icon: LayoutDashboard,
        description: "Overview of workforce operations, metrics, and alerts.",
      },
    ],
  },
  {
    label: "Workforce",
    items: [
      {
        key: "employees",
        label: "Employees",
        path: "/employees",
        icon: Users,
        description: "Manage employee accounts, status, and device bindings.",
      },
      {
        key: "attendance",
        label: "Attendance",
        path: "/attendance",
        icon: CalendarCheck2,
        description: "Track daily check-ins, check-outs, and attendance records.",
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        key: "tasks",
        label: "Tasks",
        path: "/tasks",
        icon: ClipboardList,
        description: "Create, assign, and monitor field and office tasks.",
      },
      {
        key: "task-reviews",
        label: "Task Reviews",
        path: "/task-reviews",
        icon: ClipboardCheck,
        description: "Review submitted tasks and employee rejection requests.",
      },
      {
        key: "issues",
        label: "Issues",
        path: "/issues",
        icon: AlertTriangle,
        description: "Triage reported issues and convert eligible issues to tasks.",
      },
    ],
  },
  {
    label: "Communication",
    items: [
      {
        key: "announcements",
        label: "Announcements",
        path: "/announcements",
        icon: Megaphone,
        description: "Publish company-wide and targeted employee announcements.",
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        key: "reports",
        label: "Reports",
        path: "/reports",
        icon: BarChart3,
        description: "Operational analytics, trends, and workforce reports.",
      },
      {
        key: "settings",
        label: "Settings",
        path: "/settings",
        icon: Settings,
        description: "Admin account preferences and application configuration.",
      },
    ],
  },
];

export const ALL_ADMIN_NAV_ITEMS: NavItemConfig[] = ADMIN_NAV_GROUPS.flatMap(
  (group) => group.items
);

export function findNavItemByPath(pathname: string): NavItemConfig | undefined {
  return ALL_ADMIN_NAV_ITEMS.find(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`)
  );
}
