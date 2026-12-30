import {
  createNavigationContainerRef,
  type NavigatorScreenParams,
} from "@react-navigation/native";

export type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
  ResetLinkSent: { email: string };
  ChangePassword: { forced?: boolean; token?: string } | undefined;
};

export type HomeStackParamList = {
  Dashboard: undefined;
};

export type TasksStackParamList = {
  MyTasks: { statusFilter?: string; overdueOnly?: boolean } | undefined;
  TaskDetails: { taskId: number; itemType?: "task" | "issue" };
  TaskProgress: { taskId: number };
  TaskSubmission: { taskId: number };
  RejectionRequest: {
    taskId: number;
    title?: string;
    priority?: "High" | "Medium" | "Low";
    dueAt?: string;
    approvedThisMonth?: number;
    maxPerMonth?: number;
  };
};

export type AttendanceStackParamList = {
  Attendance: undefined;
  CheckIn: undefined;
  CheckOut: undefined;
  AttendanceHistory: undefined;
};

export type IssuesStackParamList = {
  MyIssues: undefined;
  ReportIssue: undefined;
  IssueDetails: { issueId: number };
};

export type ProfileStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
  Settings: undefined;
  ChangePassword: { forced?: boolean; token?: string } | undefined;
};

export type MainTabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList>;
  TasksTab: NavigatorScreenParams<TasksStackParamList>;
  AttendanceTab: NavigatorScreenParams<AttendanceStackParamList>;
  IssuesTab: NavigatorScreenParams<IssuesStackParamList>;
  ProfileTab: NavigatorScreenParams<ProfileStackParamList>;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Notifications: undefined;
  Announcements: undefined;
  AnnouncementDetails: { announcementId: number };
};

export const navigationRef = createNavigationContainerRef<RootStackParamList>();
