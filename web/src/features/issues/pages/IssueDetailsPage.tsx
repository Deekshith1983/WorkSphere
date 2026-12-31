import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import {
  ArrowRight,
  ClipboardPlus,
  Link2,
  MapPin,
  UserCheck,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Alert,
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../../components/feedback/Feedback";
import { Modal } from "../../../components/feedback/Modal";
import {
  DatePicker,
  Select,
  Textarea,
  TextInput,
} from "../../../components/forms/FormControls";
import { PageHeader } from "../../../components/navigation/PageHeader";
import { Avatar } from "../../../components/ui/Avatar";
import { AuthenticatedImage } from "../../../components/ui/AuthenticatedImage";
import {
  DerivedOverdueBadge,
  StatusBadge,
  type IssueStatus,
} from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { isApiError } from "../../../services/apiError";
import { useEmployeesList } from "../../employees/hooks/useEmployees";
import { MapPickerModal } from "../../tasks/components/MapPickerModal";
import {
  useAssignIssue,
  useConvertIssueToTask,
  useIssueDetails,
} from "../hooks/useIssues";
import styles from "./IssueDetailsPage.module.css";

function MiniIssueMap({ lat, lng }: { lat: number; lng: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current, {
      center: [lat, lng],
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(map);
    L.circleMarker([lat, lng], {
      radius: 8,
      color: "#FFFFFF",
      weight: 2,
      fillColor: "#D99024",
      fillOpacity: 1,
    }).addTo(map);
    return () => {
      map.remove();
    };
  }, [lat, lng]);
  return <div ref={ref} className={styles.mapPreview} />;
}

function defaultDueInput(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function isPastDue(dueAt: string | null): boolean {
  if (!dueAt) return false;
  return new Date(dueAt).getTime() < new Date().getTime();
}

export function IssueDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const issueId = Number(id);

  const query = useIssueDetails(issueId);
  const employeesQuery = useEmployeesList({
    is_active: "true",
    limit: 100,
    sort_by: "name",
  });
  const assignMutation = useAssignIssue();
  const convertMutation = useConvertIssueToTask();

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [assigneeId, setAssigneeId] = useState("");
  const [assignDueAt, setAssignDueAt] = useState("");
  const [assignError, setAssignError] = useState<string | null>(null);

  const [convertOpen, setConvertOpen] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [convAssignee, setConvAssignee] = useState("");
  const [convPriority, setConvPriority] = useState<"High" | "Medium" | "Low">("Medium");
  const [convStart, setConvStart] = useState(new Date().toISOString().slice(0, 10));
  const [convDue, setConvDue] = useState(defaultDueInput());
  const [convNotes, setConvNotes] = useState("");
  const [convLat, setConvLat] = useState<number>(12.9784);
  const [convLng, setConvLng] = useState<number>(77.6408);
  const [convRadius, setConvRadius] = useState<number>(200);

  const issue = query.data?.data;

  if (query.isPending) {
    return (
      <div className={styles.page}>
        <Skeleton width="40%" height={32} />
        <Skeleton height={240} />
      </div>
    );
  }

  if (query.isError || !issue) {
    return (
      <Card>
        <ErrorState
          message={
            isApiError(query.error)
              ? query.error.message
              : "Issue details could not be loaded."
          }
          onRetry={() => void query.refetch()}
        />
      </Card>
    );
  }

  const badgeStatus: IssueStatus =
    issue.status === "resolved" || issue.status === "closed"
      ? "completed"
      : issue.status;

  const isClosed =
    issue.status === "completed" ||
    issue.status === "resolved" ||
    issue.status === "closed";

  const isInProgressOrClosed = isClosed || issue.status === "in_progress";

  const isOverdue = !isClosed && isPastDue(issue.due_at);

  const employeeOptions = (employeesQuery.data?.data.items ?? []).map((e) => ({
    value: String(e.id),
    label: `${e.name} (${e.employee_code ?? `#${e.id}`})`,
  }));

  const handleAssign = async () => {
    if (!assigneeId) {
      setAssignError("Please select an active employee.");
      return;
    }
    setAssignError(null);
    try {
      await assignMutation.mutateAsync({
        id: issue.id,
        payload: {
          assigned_to: Number(assigneeId),
          ...(assignDueAt ? { due_at: new Date(assignDueAt).toISOString() } : {}),
        },
      });
      toast.success("Issue assigned successfully.");
    } catch (err) {
      setAssignError(
        isApiError(err) ? err.message : "Unable to assign issue."
      );
    }
  };

  const openConvertModal = () => {
    setConvAssignee(issue.assigned_to ? String(issue.assigned_to) : "");
    setConvNotes(issue.description ?? "");
    setConvLat(issue.latitude ?? 12.9784);
    setConvLng(issue.longitude ?? 77.6408);
    setConvRadius(200);
    setConvertError(null);
    setConvertOpen(true);
  };

  const handleConvertToTask = async () => {
    if (!convAssignee) {
      setConvertError("Select an active employee to assign this task.");
      return;
    }
    setConvertError(null);
    try {
      const res = await convertMutation.mutateAsync({
        id: issue.id,
        payload: {
          title: issue.title,
          description: convNotes || issue.description,
          assigned_to: Number(convAssignee),
          priority: convPriority,
          start_date: convStart,
          due_at: new Date(convDue).toISOString(),
          latitude: convLat,
          longitude: convLng,
          radius_m: convRadius,
        },
      });
      toast.success(`Converted to Task #TSK-${res.data.task.id}.`);
      setConvertOpen(false);
    } catch (err) {
      setConvertError(
        isApiError(err) ? err.message : "Unable to convert issue into a task."
      );
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title={issue.title}
        description={`#ISS-${issue.id} · Reported ${issue.created_at.slice(0, 10)}`}
        backTo="/issues"
        backLabel="Back to Issues"
        breadcrumbs={[
          { label: "Admin", to: "/dashboard" },
          { label: "Issues", to: "/issues" },
          { label: `#ISS-${issue.id}` },
        ]}
        actions={
          issue.linked_task_id ? (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Link2 size={14} />}
              onClick={() => navigate(`/tasks/${issue.linked_task_id}`)}
            >
              Open Task #TSK-{issue.linked_task_id}
            </Button>
          ) : !isInProgressOrClosed ? (
            <Button
              size="sm"
              leftIcon={<ClipboardPlus size={14} />}
              onClick={openConvertModal}
            >
              Convert to Task
            </Button>
          ) : undefined
        }
      />

      <div className={styles.layout}>
        <div className={styles.col}>
          <Card title="Reported Details">
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <StatusBadge status={badgeStatus} />
              {isOverdue && <DerivedOverdueBadge />}
            </div>
            <p className={styles.desc}>
              {issue.description || "No description provided."}
            </p>

            {issue.attachments.length === 0 ? (
              <div style={{ marginTop: 12 }}>
                <EmptyState title="No photos attached to this issue" />
              </div>
            ) : (
              <div className={styles.gallery}>
                {issue.attachments.map((att) => (
                  <AuthenticatedImage
                    key={att.id}
                    url={att.url}
                    alt={`Issue photo ${att.id}`}
                    className={styles.thumb}
                    onClick={() => setPreviewUrl(att.url)}
                  />
                ))}
              </div>
            )}
          </Card>

          <Card title="Reported Location">
            {issue.latitude != null && issue.longitude != null ? (
              <>
                <MiniIssueMap lat={issue.latitude} lng={issue.longitude} />
                <div
                  className={styles.coords}
                  style={{ display: "flex", alignItems: "center", gap: 6 }}
                >
                  <MapPin size={14} color="var(--color-warning)" />
                  <span>
                    {issue.latitude.toFixed(6)}, {issue.longitude.toFixed(6)}
                  </span>
                </div>
              </>
            ) : (
              <p className={styles.desc}>
                No GPS coordinates were captured for this report.
              </p>
            )}
          </Card>
        </div>

        <div className={styles.col}>
          <section className={styles.heroCard}>
            <div className={styles.heroLabel}>Reported by</div>
            <div className={styles.empRow}>
              <Avatar name={issue.reported_by_name ?? "Employee"} size="md" />
              <div>
                <div className={styles.empName}>
                  {issue.reported_by_name ?? `Employee #${issue.reported_by}`}
                </div>
                <div className={styles.empSub}>
                  {issue.reported_by_code ?? "Reporter"}
                </div>
              </div>
            </div>
            <div className={styles.heroMeta}>
              <div className={styles.heroMetaRow}>
                <span>Assigned to</span>
                <strong>
                  {issue.assigned_to_name ??
                    (issue.assigned_to
                      ? `Employee #${issue.assigned_to}`
                      : "Unassigned")}
                </strong>
              </div>
              <div className={styles.heroMetaRow}>
                <span>Reported</span>
                <span className="tabular-nums">
                  {issue.created_at.slice(0, 10)}
                </span>
              </div>
              <div className={styles.heroMetaRow}>
                <span>Deadline</span>
                <span className="tabular-nums">
                  {issue.due_at ? issue.due_at.slice(0, 10) : "Not set"}
                </span>
              </div>
            </div>
          </section>

          {issue.linked_task_id ? (
            <Card
              title="Linked Task"
              subtitle="Converted into a structured task (single source of truth)"
            >
              <Alert tone="info">
                Status stays synchronized between this issue and{" "}
                <strong>Task #TSK-{issue.linked_task_id}</strong>.
              </Alert>
              <div style={{ marginTop: 12 }}>
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  rightIcon={<ArrowRight size={14} />}
                  onClick={() => navigate(`/tasks/${issue.linked_task_id}`)}
                >
                  Open Task #TSK-{issue.linked_task_id}
                </Button>
              </div>
            </Card>
          ) : !isInProgressOrClosed ? (
            <Card
              title="Assign Employee"
              subtitle="Assign directly or convert to a task with full tracking"
            >
              <div className={styles.formStack}>
                {assignError && <Alert tone="error">{assignError}</Alert>}
                <Select
                  label="Select active employee"
                  placeholder="Choose employee"
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  options={employeeOptions}
                />
                <TextInput
                  label="Resolution deadline (optional)"
                  type="datetime-local"
                  value={assignDueAt}
                  onChange={(e) => setAssignDueAt(e.target.value)}
                />
                <Button
                  loading={assignMutation.isPending}
                  leftIcon={<UserCheck size={14} />}
                  onClick={() => void handleAssign()}
                >
                  Assign Employee
                </Button>
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      <Modal
        open={convertOpen}
        onClose={() => setConvertOpen(false)}
        title="Convert Issue to Task"
        description="Creates one linked task referencing this issue without duplicating the issue record."
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setConvertOpen(false)}
              disabled={convertMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              loading={convertMutation.isPending}
              onClick={() => void handleConvertToTask()}
            >
              Convert to Task
            </Button>
          </>
        }
      >
        <div className={styles.formStack}>
          {convertError && <Alert tone="error">{convertError}</Alert>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Select
              label="Assigned employee"
              required
              placeholder="Choose active employee"
              value={convAssignee}
              onChange={(e) => setConvAssignee(e.target.value)}
              options={employeeOptions}
            />
            <Select
              label="Priority"
              required
              value={convPriority}
              onChange={(e) =>
                setConvPriority(e.target.value as "High" | "Medium" | "Low")
              }
              options={[
                { value: "High", label: "High" },
                { value: "Medium", label: "Medium" },
                { value: "Low", label: "Low" },
              ]}
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <DatePicker
              label="Start date"
              required
              value={convStart}
              onChange={(e) => setConvStart(e.target.value)}
            />
            <TextInput
              label="Deadline (date & time)"
              type="datetime-local"
              required
              value={convDue}
              onChange={(e) => setConvDue(e.target.value)}
            />
          </div>
          <Textarea
            label="Task instructions"
            value={convNotes}
            onChange={(e) => setConvNotes(e.target.value)}
          />
          <div
            style={{
              padding: "var(--space-3) var(--space-4)",
              borderRadius: "var(--radius-md)",
              backgroundColor: "var(--color-bg)",
              border: "var(--border-default)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div className={styles.coords}>
              <strong>Site location:</strong> {convLat.toFixed(5)}°,{" "}
              {convLng.toFixed(5)}° · {convRadius}m radius
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<MapPin size={14} />}
              onClick={() => setMapOpen(true)}
            >
              Select on Map
            </Button>
          </div>
        </div>
      </Modal>

      <MapPickerModal
        open={mapOpen}
        initialValue={{
          latitude: convLat,
          longitude: convLng,
          radius_m: convRadius,
        }}
        onClose={() => setMapOpen(false)}
        onSelect={(picked) => {
          setConvLat(picked.latitude);
          setConvLng(picked.longitude);
          setConvRadius(picked.radius_m);
        }}
      />

      <Modal
        open={Boolean(previewUrl)}
        onClose={() => setPreviewUrl(null)}
        title="Issue Photo Preview"
        size="lg"
      >
        {previewUrl && (
          <AuthenticatedImage
            url={previewUrl}
            alt="Full issue photo preview"
            className={styles.fullPreview}
          />
        )}
      </Modal>
    </div>
  );
}
