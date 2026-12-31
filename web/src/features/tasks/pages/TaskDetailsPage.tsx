import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import { AlertTriangle, MapPin, Pencil } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import {
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../../components/feedback/Feedback";
import { Modal } from "../../../components/feedback/Modal";
import { PageHeader } from "../../../components/navigation/PageHeader";
import { AuthenticatedImage } from "../../../components/ui/AuthenticatedImage";
import {
  DerivedOverdueBadge,
  PriorityBadge,
  RejectionBadge,
  StatusBadge,
  type TaskStatus,
} from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card, InfoCard } from "../../../components/ui/Card";
import { isApiError } from "../../../services/apiError";
import { TaskFormModal } from "../components/TaskFormModal";
import { useTaskDetails } from "../hooks/useTasks";
import styles from "./TaskDetailsPage.module.css";

function MiniLocationMap({
  lat,
  lng,
  radius,
}: {
  lat: number;
  lng: number;
  radius: number;
}) {
  const elRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!elRef.current) return;
    const map = L.map(elRef.current, {
      center: [lat, lng],
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(map);
    L.circle([lat, lng], {
      radius,
      color: "#18A999",
      fillColor: "#18A999",
      fillOpacity: 0.2,
      weight: 2,
    }).addTo(map);
    L.circleMarker([lat, lng], {
      radius: 7,
      color: "#FFFFFF",
      weight: 2,
      fillColor: "#172B4D",
      fillOpacity: 1,
    }).addTo(map);
    return () => {
      map.remove();
    };
  }, [lat, lng, radius]);

  return <div ref={elRef} className={styles.mapPreview} />;
}

export function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const taskId = Number(id);

  const query = useTaskDetails(taskId);
  const [editOpen, setEditOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const task = query.data?.data;

  if (query.isPending) {
    return (
      <div className={styles.page}>
        <Skeleton width="40%" height={32} />
        <Skeleton height={240} />
      </div>
    );
  }

  if (query.isError || !task) {
    return (
      <Card>
        <ErrorState
          message={
            isApiError(query.error)
              ? query.error.message
              : "Task details could not be loaded."
          }
          onRetry={() => void query.refetch()}
        />
      </Card>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title={task.title}
        description={`#TSK-${task.id} · Due ${new Date(task.due_at).toLocaleString()}`}
        backTo="/tasks"
        backLabel="Back to Tasks"
        breadcrumbs={[
          { label: "Admin", to: "/dashboard" },
          { label: "Tasks", to: "/tasks" },
          { label: `#TSK-${task.id}` },
        ]}
        actions={
          task.status !== "approved" && task.status !== "in_progress" ? (
            <Button
              size="sm"
              leftIcon={<Pencil size={14} />}
              onClick={() => setEditOpen(true)}
            >
              Edit Task
            </Button>
          ) : undefined
        }
      />

      <div className={styles.layout}>
        <div className={styles.col}>
          <Card title="Task Details">
            <div className={styles.badges}>
              {task.status !== "rejected" && (
                <StatusBadge status={task.status as TaskStatus} />
              )}
              {task.is_overdue &&
                task.status !== "submitted" &&
                task.status !== "approved" && <DerivedOverdueBadge />}
              <PriorityBadge priority={task.priority} />
              <RejectionBadge status={task.rejection_status} />
            </div>
            <p className={styles.desc}>
              {task.description || "No description provided."}
            </p>
          </Card>

          {task.original_issue && (
            <Card
              title="Originating Reported Issue"
              subtitle={`Linked issue #ISS-${task.original_issue.id}`}
              headerAction={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/issues")}
                >
                  Open Issues
                </Button>
              }
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <AlertTriangle size={18} color="var(--color-warning)" />
                <div>
                  <div style={{ fontWeight: 600 }}>{task.original_issue.title}</div>
                  {task.original_issue.description && (
                    <p className={styles.desc} style={{ marginTop: 4 }}>
                      {task.original_issue.description}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          )}

          <Card
            title="Attachments"
            subtitle={`${task.attachments.length} uploaded`}
          >
            {task.attachments.length === 0 ? (
              <EmptyState title="No attachments uploaded yet" />
            ) : (
              <div className={styles.gallery}>
                {task.attachments.map((att) => (
                  <AuthenticatedImage
                    key={att.id}
                    url={att.url}
                    alt={`Task attachment ${att.id}`}
                    className={styles.thumb}
                    onClick={() => setPreviewUrl(att.url)}
                  />
                ))}
              </div>
            )}
          </Card>

          <Card title="Progress & Activity History">
            {task.updates.length === 0 ? (
              <EmptyState title="No updates recorded yet" />
            ) : (
              <ul className={styles.timeline}>
                {task.updates.map((u) => (
                  <li key={u.id} className={styles.timelineItem}>
                    <div className={styles.timelineTop}>
                      <strong>{u.user_name ?? `User #${u.user_id}`}</strong>
                      <span>{new Date(u.created_at).toLocaleString()}</span>
                    </div>
                    <p className={styles.timelineNote}>{u.note}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className={styles.col}>
          <InfoCard
            title="Assignment & Schedule"
            items={[
              {
                label: "Assigned Employee",
                value: (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(`/employees/${task.assigned_to}`)}
                  >
                    {task.assigned_to_name ?? `#${task.assigned_to}`}
                  </Button>
                ),
              },
              { label: "Start Date", value: task.start_date },
              {
                label: "Deadline",
                value: new Date(task.due_at).toLocaleString(),
              },
              { label: "Priority", value: <PriorityBadge priority={task.priority} /> },
            ]}
          />

          <Card title="Site Location & Radius">
            {task.latitude != null && task.longitude != null ? (
              <>
                <MiniLocationMap
                  lat={task.latitude}
                  lng={task.longitude}
                  radius={task.radius_m ?? 250}
                />
                <div
                  className={styles.coords}
                  style={{ display: "flex", alignItems: "center", gap: 6 }}
                >
                  <MapPin size={14} color="var(--color-accent)" />
                  <span>
                    {task.latitude.toFixed(6)}, {task.longitude.toFixed(6)} ·{" "}
                    {task.radius_m ?? 0}m radius
                  </span>
                </div>
              </>
            ) : (
              <p className={styles.desc}>No location configured.</p>
            )}
          </Card>
        </div>
      </div>

      <TaskFormModal
        open={editOpen}
        task={task}
        onClose={() => setEditOpen(false)}
        onSaved={(msg) => toast.success(msg)}
      />

      <Modal
        open={Boolean(previewUrl)}
        onClose={() => setPreviewUrl(null)}
        title="Attachment Preview"
        size="lg"
      >
        {previewUrl && (
          <AuthenticatedImage
            url={previewUrl}
            alt="Full attachment preview"
            className={styles.fullPreview}
          />
        )}
      </Modal>
    </div>
  );
}
