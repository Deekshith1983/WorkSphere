export interface AdminNotification {
  id: number;
  user_id: number;
  announcement_id: number | null;
  type: string;
  title: string;
  body: string;
  related_id: number | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface NotificationListParams {
  type?: string;
  page?: number;
  limit?: number;
}

export interface NotificationListResponse {
  items: AdminNotification[];
  unread_count: number;
  pagination: NotificationPagination;
}
