import { format } from "date-fns";
import { Calendar, Megaphone, User, Users } from "lucide-react";

import { ErrorState, Skeleton } from "../../../components/feedback/Feedback";
import { Modal } from "../../../components/feedback/Modal";
import { Button } from "../../../components/ui/Button";
import { normalizeApiError } from "../../../services/apiError";
import { useAnnouncementDetails } from "../hooks/useAnnouncements";
import type { Announcement } from "../types/announcement.types";
import {
  formatAnnouncementTimestamp,
  parseAnnouncementDate,
} from "../utils/announcementDate";

export interface AnnouncementDetailsModalProps {
  announcementId: number | null;
  fallback?: Announcement | null;
  onClose: () => void;
}

export function AnnouncementDetailsModal({
  announcementId,
  fallback,
  onClose,
}: AnnouncementDetailsModalProps) {
  const open = announcementId != null;
  const query = useAnnouncementDetails(announcementId);
  const announcement = query.data?.data ?? fallback ?? null;

  const isIndividual = announcement?.target_type === "individual";
  const createdDate = announcement
    ? parseAnnouncementDate(announcement.created_at)
    : null;
  const formattedFullDate =
    createdDate && !Number.isNaN(createdDate.getTime())
      ? format(createdDate, "EEEE, d MMMM yyyy · hh:mm a")
      : announcement?.created_at ?? "—";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={announcement ? announcement.title : "Announcement Details"}
      description={
        announcement
          ? `Published ${formatAnnouncementTimestamp(announcement.created_at)}`
          : "Loading announcement details..."
      }
      size="md"
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      {query.isLoading && !announcement ? (
        <div style={{ display: "grid", gap: "12px" }}>
          <Skeleton height={24} width="40%" />
          <Skeleton height={16} width="70%" />
          <Skeleton height={120} width="100%" />
        </div>
      ) : query.isError && !announcement ? (
        <ErrorState
          title="Could not load announcement"
          message={normalizeApiError(query.error).message}
          onRetry={() => void query.refetch()}
        />
      ) : announcement ? (
        <div style={{ display: "grid", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              alignItems: "center",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: 600,
                backgroundColor: isIndividual ? "#f1f5f9" : "#dcf7f1",
                color: isIndividual ? "#1e293b" : "#0f766e",
              }}
            >
              {isIndividual ? <User size={13} /> : <Users size={13} />}
              {isIndividual
                ? `To: ${announcement.target_employee_name ?? "Specific Employee"}`
                : "Everyone (All active employees)"}
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "12px",
                color: "#697586",
              }}
            >
              <Megaphone size={13} />
              Announcement #{announcement.id}
            </span>
          </div>

          <div
            style={{
              padding: "16px",
              borderRadius: "10px",
              backgroundColor: "#f8fafc",
              border: "1px solid #e3e8ef",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              lineHeight: 1.6,
              fontSize: "14px",
              color: "#172033",
              maxHeight: "320px",
              overflowY: "auto",
            }}
          >
            {announcement.body}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px",
              paddingTop: "12px",
              borderTop: "1px solid #e3e8ef",
              fontSize: "13px",
            }}
          >
            <div>
              <div style={{ color: "#697586", marginBottom: "4px" }}>
                Created by
              </div>
              <div style={{ fontWeight: 600, color: "#172033" }}>
                {announcement.sent_by_name ?? "Admin"}
              </div>
            </div>

            <div>
              <div style={{ color: "#697586", marginBottom: "4px" }}>
                Target audience
              </div>
              <div style={{ fontWeight: 600, color: "#172033" }}>
                {isIndividual
                  ? announcement.target_employee_name ?? "Specific employee"
                  : "All active employees"}
              </div>
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <div
                style={{
                  color: "#697586",
                  marginBottom: "4px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <Calendar size={13} />
                Published on
              </div>
              <div style={{ fontWeight: 500, color: "#172033" }}>
                {formattedFullDate}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
