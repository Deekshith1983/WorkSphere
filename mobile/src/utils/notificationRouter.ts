import { navigationRef } from "../navigation/navigationTypes";

export interface NotificationRoutePayload {
  type?: string;
  related_id?: number | string | null;
  announcement_id?: number | string | null;
}

function toPositiveInt(value: unknown): number | null {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

/**
 * Navigates to the relevant screen for a notification tap (in-app, background, or terminated).
 * Validates IDs safely so invalid payloads never crash navigation.
 */
export function navigateFromNotification(
  payload: NotificationRoutePayload
): boolean {
  if (!navigationRef.isReady()) {
    return false;
  }

  const type = String(payload.type ?? "").toLowerCase();
  const announcementId = toPositiveInt(payload.announcement_id);
  const relatedId = toPositiveInt(payload.related_id);

  // Only announcements have a dedicated detail screen
  if (type === "announcement" || announcementId != null) {
    const id = announcementId ?? relatedId;
    if (id != null) {
      navigationRef.navigate("AnnouncementDetails", { announcementId: id });
      return true;
    }
    return false;
  }

  if (type.startsWith("task_") && relatedId != null) {
    navigationRef.navigate("MainTabs", {
      screen: "TasksTab",
      params: {
        screen: "TaskDetails",
        params: { taskId: relatedId, itemType: "task" },
        initial: false,
      },
    });
    return true;
  }

  if (type.startsWith("issue_") && relatedId != null) {
    navigationRef.navigate("MainTabs", {
      screen: "IssuesTab",
      params: {
        screen: "IssueDetails",
        params: { issueId: relatedId },
        initial: false,
      },
    });
    return true;
  }

  return false;
}
