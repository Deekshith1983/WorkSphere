export type AnnouncementTargetType = "all" | "individual";

export interface Announcement {
  id: number;
  sent_by: number;
  sent_by_name: string | null;
  target_type: AnnouncementTargetType;
  target_id: number | null;
  target_employee_name: string | null;
  title: string;
  body: string;
  created_at: string;
}

export interface AnnouncementPagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface AnnouncementListParams {
  search?: string;
  target_type?: AnnouncementTargetType;
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
}

export interface AnnouncementListResponse {
  items: Announcement[];
  pagination: AnnouncementPagination;
}

export interface CreateAnnouncementPayload {
  title: string;
  body: string;
  target_type: AnnouncementTargetType;
  target_id?: number | null;
}

export interface CreateAnnouncementResponse {
  announcement: Announcement;
  notifications_created: number;
  push_attempted: boolean;
  push_sent: number;
  push_failed: number;
}
