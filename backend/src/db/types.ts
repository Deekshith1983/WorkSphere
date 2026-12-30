export type UserRole = "admin" | "employee";
export type TaskPriority = "High" | "Medium" | "Low";
export type TaskStatus =
  | "assigned"
  | "accepted"
  | "rejected"
  | "in_progress"
  | "submitted"
  | "approved";
export type IssueStatus =
  | "reported"
  | "assigned"
  | "in_progress"
  | "completed"
  | "resolved"
  | "closed";
export type AnnouncementTargetType = "all" | "individual";

export interface UserRow {
  id: number;
  employee_code: string | null;
  name: string;
  email: string;
  phone: string | null;
  password_hash: string;
  role: UserRole;
  designation: string | null;
  device_id: string | null;
  profile_photo_path: string | null;
  must_change_password: number;
  temp_password_expires_at: string | null;
  is_active: number;
}

export interface TaskRow {
  id: number;
  title: string;
  description: string | null;
  assigned_to: number | null;
  created_by: number;
  priority: TaskPriority;
  start_date: string;
  due_at: string;
  status: TaskStatus;
  latitude: number | null;
  longitude: number | null;
  radius_m: number | null;
  issue_id: number | null;
}

export interface TaskUpdateRow {
  id: number;
  task_id: number;
  user_id: number;
  status: string;
  note: string | null;
  created_at: string;
}

export interface TaskAttachmentRow {
  id: number;
  task_id: number;
  file_path: string;
  uploaded_at: string;
}

export interface AttendanceRow {
  id: number;
  user_id: number;
  date: string;
  is_late: number;
  check_in_time: string | null;
  check_in_latitude: number | null;
  check_in_longitude: number | null;
  check_in_selfie_path: string | null;
  check_out_time: string | null;
  check_out_latitude: number | null;
  check_out_longitude: number | null;
  check_out_selfie_path: string | null;
}

export interface IssueRow {
  id: number;
  reported_by: number;
  assigned_to: number | null;
  title: string;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  status: IssueStatus;
  due_at: string | null;
  created_at: string;
}

export interface IssueAttachmentRow {
  id: number;
  issue_id: number;
  file_path: string;
  uploaded_at: string;
}

export interface AnnouncementRow {
  id: number;
  sent_by: number;
  target_type: AnnouncementTargetType;
  target_id: number | null;
  title: string;
  body: string;
  created_at: string;
}

export interface NotificationRow {
  id: number;
  user_id: number;
  announcement_id: number | null;
  type: string;
  title: string;
  body: string;
  related_id: number | null;
  is_read: number;
  created_at: string;
}

export interface DeviceTokenRow {
  id: number;
  user_id: number;
  fcm_token: string;
}

export interface RevokedTokenRow {
  id: number;
  jti: string;
  revoked_at: string;
}

export interface OfficeSettingsRow {
  id: number;
  latitude: number;
  longitude: number;
  radius_m: number;
  start_time: string;
}
