import { createBrowserRouter, Navigate } from "react-router-dom";

import { ModulePlaceholderPage } from "../components/navigation/ModulePlaceholderPage";
import { ALL_ADMIN_NAV_ITEMS } from "../config/navigation";
import {
  GuestRoute,
  ProtectedRoute,
} from "../features/auth/components/RouteGuards";
import { ForgotPasswordPage } from "../features/auth/pages/ForgotPasswordPage";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { PasswordChangedPage } from "../features/auth/pages/PasswordChangedPage";
import { ResetLinkSentPage } from "../features/auth/pages/ResetLinkSentPage";
import { ResetPasswordPage } from "../features/auth/pages/ResetPasswordPage";
import { AnnouncementsPage } from "../features/announcements/pages/AnnouncementsPage";
import { AttendancePage } from "../features/attendance/pages/AttendancePage";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage";
import { EmployeeDetailsPage } from "../features/employees/pages/EmployeeDetailsPage";
import { EmployeesPage } from "../features/employees/pages/EmployeesPage";
import { IssueDetailsPage } from "../features/issues/pages/IssueDetailsPage";
import { IssuesPage } from "../features/issues/pages/IssuesPage";
import { NotificationsPage } from "../features/notifications/pages/NotificationsPage";
import { ReportsPage } from "../features/reports/pages/ReportsPage";
import { SettingsPage } from "../features/settings/pages/SettingsPage";
import { TaskDetailsPage } from "../features/tasks/pages/TaskDetailsPage";
import { TaskReviewDetailPage } from "../features/tasks/pages/TaskReviewDetailPage";
import { TaskReviewsPage } from "../features/tasks/pages/TaskReviewsPage";
import { TasksPage } from "../features/tasks/pages/TasksPage";
import { AdminLayout } from "../layouts/AdminLayout";
import { FoundationPage } from "./FoundationPage";
import { NotFoundPage } from "./NotFoundPage";

export const router = createBrowserRouter([
  // Public auth routes (redirect to /dashboard if already signed in as Admin)
  {
    element: <GuestRoute />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
      { path: "/reset-sent", element: <ResetLinkSentPage /> },
      { path: "/reset-password", element: <ResetPasswordPage /> },
      { path: "/password-changed", element: <PasswordChangedPage /> },
    ],
  },
  // Protected Admin routes
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <AdminLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/dashboard" replace />,
          },
          {
            path: "dashboard",
            element: <DashboardPage />,
          },
          {
            path: "employees",
            element: <EmployeesPage />,
          },
          {
            path: "employees/:id",
            element: <EmployeeDetailsPage />,
          },
          {
            path: "tasks",
            element: <TasksPage />,
          },
          {
            path: "tasks/:id",
            element: <TaskDetailsPage />,
          },
          {
            path: "task-reviews",
            element: <TaskReviewsPage />,
          },
          {
            path: "task-reviews/:id",
            element: <TaskReviewDetailPage />,
          },
          {
            path: "attendance",
            element: <AttendancePage />,
          },
          {
            path: "issues",
            element: <IssuesPage />,
          },
          {
            path: "issues/:id",
            element: <IssueDetailsPage />,
          },
          {
            path: "announcements",
            element: <AnnouncementsPage />,
          },
          {
            path: "reports",
            element: <ReportsPage />,
          },
          {
            path: "notifications",
            element: <NotificationsPage />,
          },
          {
            path: "settings",
            element: <SettingsPage />,
          },
          ...ALL_ADMIN_NAV_ITEMS.filter(
            (i) =>
              i.key !== "dashboard" &&
              i.key !== "employees" &&
              i.key !== "tasks" &&
              i.key !== "task-reviews" &&
              i.key !== "attendance" &&
              i.key !== "issues" &&
              i.key !== "announcements" &&
              i.key !== "reports" &&
              i.key !== "settings"
          ).map(
            (item) => ({
              path: item.path.slice(1),
              element: (
                <ModulePlaceholderPage
                  title={item.label}
                  description={item.description}
                  icon={item.icon}
                />
              ),
            })
          ),
          {
            path: "design-system",
            element: <FoundationPage />,
          },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
