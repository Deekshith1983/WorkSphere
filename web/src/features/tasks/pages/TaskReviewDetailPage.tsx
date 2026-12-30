import { useState } from "react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  RotateCcw,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Alert,
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../../components/feedback/Feedback";
import { ConfirmDialog, Modal } from "../../../components/feedback/Modal";
import {
  Select,
  Textarea,
  TextInput,
} from "../../../components/forms/FormControls";
import { PageHeader } from "../../../components/navigation/PageHeader";
import { Avatar } from "../../../components/ui/Avatar";
import { AuthenticatedImage } from "../../../components/ui/AuthenticatedImage";
import {
  PriorityBadge,
  RejectionBadge,
  StatusBadge,
  type TaskStatus,
} from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { isApiError } from "../../../services/apiError";
import { useEmployeesList } from "../../employees/hooks/useEmployees";
import {
  useAssignTask,
  useDecideRejection,
  useReviewTask,
  useTaskDetails,
} from "../hooks/useTasks";
import styles from "./TaskReviewDetailPage.module.css";

export function TaskReviewDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const taskId = Number(id);

  const query = useTaskDetails(taskId);
  const reviewMutation = useReviewTask();
  const rejectionMutation = useDecideRejection();
  const assignMutation = useAssignTask();
  const employeesQuery = useEmployeesList({
    is_active: "true",
    limit: 100,
    sort_by: "name",
  });

  const [approveOpen, setApproveOpen] = useState(false);
  const [changesOpen, setChangesOpen] = useState(false);
  const [changesNote, setChangesNote] = useState("");
  const [changesDueAt, setChangesDueAt] = useState("");
  const [changesError, setChangesError] = useState<string | null>(null);

  const [rejectDecision, setRejectDecision] = useState<"approve" | "deny" | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const [reassignOpen, setReassignOpen] = useState(false);
  const [newAssigneeId, setNewAssigneeId] = useState("");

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
              : "Review details could not be loaded."
          }
          onRetry={() => void query.refetch()}
        />
      </Card>
    );
  }

  const latestSubmission = [...task.updates]
    .reverse()
    .find((u) => u.note && (u.update_type === "submitted" || task.status === "submitted"));

  const isSubmitted = task.status === "submitted";
  const hasPendingRejection = task.rejection_status === "pending";
  const canReassign = task.status === "rejected";

  const handleApproveWork = async () => {
    try {
      await reviewMutation.mutateAsync({
        id: task.id,
        decision: "approve",
        note: "Work approved by Admin",
      });
      toast.success("Task approved.");
      setApproveOpen(false);
    } catch (err) {
      toast.error(isApiError(err) ? err.message : "Unable to approve task.");
    }
  };

  const handleRequestChanges = async () => {
    const trimmed = changesNote.trim();
    if (trimmed.length < 5) {
      setChangesError("Please explain the required corrections (min 5 characters).");
      return;
    }
    setChangesError(null);
    try {
      await reviewMutation.mutateAsync({
        id: task.id,
        decision: "request_changes",
        note: trimmed,
        ...(changesDueAt ? { due_at: new Date(changesDueAt).toISOString() } : {}),
      });
      toast.success("Changes requested. Task returned to In Progress.");
      setChangesOpen(false);
      setChangesNote("");
      setChangesDueAt("");
    } catch (err) {
      setChangesError(
        isApiError(err) ? err.message : "Unable to request changes."
      );
    }
  };

  const handleDecideRejection = async () => {
    if (!rejectDecision) return;
    try {
      await rejectionMutation.mutateAsync({
        id: task.id,
        decision: rejectDecision,
        note: rejectNote.trim() || undefined,
      });
      toast.success(
        rejectDecision === "approve"
          ? "Rejection approved. Employee released from task."
          : "Rejection denied. Employee remains assigned."
      );
      setRejectDecision(null);
      setRejectNote("");
    } catch (err) {
      toast.error(
        isApiError(err) ? err.message : "Unable to save rejection decision."
      );
    }
  };

  const handleReassign = async () => {
    if (!newAssigneeId) return;
    try {
      await assignMutation.mutateAsync({
        id: task.id,
        assignedTo: Number(newAssigneeId),
        note: "Reassigned after approved rejection",
      });
      toast.success("Task reassigned successfully.");
      setReassignOpen(false);
      navigate("/tasks/" + task.id);
    } catch (err) {
      toast.error(isApiError(err) ? err.message : "Unable to reassign task.");
    }
  };

  const employeeOptions = (employeesQuery.data?.data.items ?? []).map((e) => ({
    value: String(e.id),
    label: `${e.name} (${e.employee_code ?? `#${e.id}`})`,
  }));

  return (
    <div className={styles.page}>
      <PageHeader
        title={task.title}
        description={`#TSK-${task.id} · Review & Decision`}
        breadcrumbs={[
          { label: "Admin", to: "/dashboard" },
          { label: "Task Reviews", to: "/task-reviews" },
          { label: `#TSK-${task.id}` },
        ]}
        actions={
          <div className={styles.actionsRow}>
            {isSubmitted && (
              <>
                <Button
                  variant="destructive"
                  size="sm"
                  leftIcon={<RotateCcw size={14} />}
                  onClick={() => setChangesOpen(true)}
                >
                  Request changes
                </Button>
                <Button
                  size="sm"
                  leftIcon={<CheckCircle2 size={14} />}
                  onClick={() => setApproveOpen(true)}
                >
                  Approve
                </Button>
              </>
            )}
            {hasPendingRejection && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<XCircle size={14} />}
                  onClick={() => setRejectDecision("deny")}
                >
                  Deny rejection
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  leftIcon={<CheckCircle2 size={14} />}
                  onClick={() => setRejectDecision("approve")}
                >
                  Approve rejection
                </Button>
              </>
            )}
            {canReassign && (
              <Button
                size="sm"
                leftIcon={<UserCheck size={14} />}
                onClick={() => setReassignOpen(true)}
              >
                Reassign employee
              </Button>
            )}
          </div>
        }
      />

      {hasPendingRejection && (
        <Alert tone="warning" title="Rejection request pending Admin decision">
          The employee remains responsible for this task until you approve or
          deny their request.
        </Alert>
      )}

      <div className={styles.layout}>
        <div className={styles.col}>
          <Card
            title="Submitted proof photos"
            subtitle={`${task.attachments.length} attachment${task.attachments.length === 1 ? "" : "s"}`}
          >
            {task.attachments.length === 0 ? (
              <EmptyState title="No photos uploaded" />
            ) : (
              <div className={styles.gallery}>
                {task.attachments.map((att) => (
                  <AuthenticatedImage
                    key={att.id}
                    url={att.url}
                    alt={`Proof ${att.id}`}
                    className={styles.thumb}
                    onClick={() => setPreviewUrl(att.url)}
                  />
                ))}
              </div>
            )}

            {latestSubmission && (
              <div className={styles.noteBox}>
                <strong>Latest note:</strong> {latestSubmission.note}
              </div>
            )}
          </Card>

          <Card title="Task timeline">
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
                    <p style={{ fontSize: "var(--text-sm)" }}>{u.note}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className={styles.col}>
          <section className={styles.heroCard}>
            <div className={styles.heroTop}>
              <span style={{ fontSize: "var(--text-xs)", color: "rgba(255,255,255,0.72)" }}>
                Assigned employee
              </span>
              <PriorityBadge priority={task.priority} />
            </div>

            <div className={styles.empRow}>
              <Avatar name={task.assigned_to_name ?? "Unassigned"} size="md" />
              <div>
                <div className={styles.empName}>
                  {task.assigned_to_name ?? "Released (Unassigned)"}
                </div>
                <div className={styles.empSub}>
                  {task.assigned_to_code ?? "No active assignee"}
                </div>
              </div>
            </div>

            <div className={styles.heroMeta}>
              <div className={styles.heroMetaRow}>
                <span>Status</span>
                {task.status !== "rejected" ? (
                  <StatusBadge status={task.status as TaskStatus} />
                ) : (
                  <RejectionBadge status="approved" />
                )}
              </div>
              {task.rejection_status !== "none" && (
                <div className={styles.heroMetaRow}>
                  <span>Rejection</span>
                  <RejectionBadge status={task.rejection_status} />
                </div>
              )}
              <div className={styles.heroMetaRow}>
                <span>Start date</span>
                <span className="tabular-nums">{task.start_date}</span>
              </div>
              <div className={styles.heroMetaRow}>
                <span>Deadline</span>
                <span className="tabular-nums">
                  {new Date(task.due_at).toLocaleString()}
                </span>
              </div>
            </div>
          </section>

          <Card title="Instructions">
            <p
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text-secondary)",
                whiteSpace: "pre-wrap",
                lineHeight: 1.6,
              }}
            >
              {task.description || "No instructions provided."}
            </p>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        onConfirm={() => void handleApproveWork()}
        loading={reviewMutation.isPending}
        title="Approve submitted task?"
        description="This marks the task as Approved (completed) and notifies the employee."
        confirmLabel="Approve task"
      />

      <Modal
        open={changesOpen}
        onClose={() => setChangesOpen(false)}
        title="Request Changes"
        description="The task will return to In Progress and the employee will be notified with your instructions."
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setChangesOpen(false)}
              disabled={reviewMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={reviewMutation.isPending}
              onClick={() => void handleRequestChanges()}
            >
              Send Feedback
            </Button>
          </>
        }
      >
        <div style={{ display: "grid", gap: "var(--space-3)" }}>
          {changesError && <Alert tone="error">{changesError}</Alert>}
          <Textarea
            label="Corrections required"
            required
            placeholder="Explain clearly what needs to be fixed or resubmitted..."
            value={changesNote}
            onChange={(e) => setChangesNote(e.target.value)}
          />
          <TextInput
            label="Updated deadline (optional)"
            type="datetime-local"
            value={changesDueAt}
            onChange={(e) => setChangesDueAt(e.target.value)}
          />
        </div>
      </Modal>

      <Modal
        open={rejectDecision !== null}
        onClose={() => setRejectDecision(null)}
        title={
          rejectDecision === "approve"
            ? "Approve Rejection Request?"
            : "Deny Rejection Request?"
        }
        description={
          rejectDecision === "approve"
            ? "Approving releases the employee from this task and consumes 1 approved rejection for this calendar month (enforced by backend)."
            : "Denying leaves the employee responsible for this task. Their monthly rejection limit is unaffected."
        }
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setRejectDecision(null)}
              disabled={rejectionMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant={rejectDecision === "approve" ? "destructive" : "primary"}
              loading={rejectionMutation.isPending}
              onClick={() => void handleDecideRejection()}
            >
              {rejectDecision === "approve" ? "Approve & Release" : "Deny Request"}
            </Button>
          </>
        }
      >
        <Textarea
          label="Admin remarks (optional)"
          placeholder="Add a brief reason or instruction for the employee..."
          value={rejectNote}
          onChange={(e) => setRejectNote(e.target.value)}
        />
      </Modal>

      <Modal
        open={reassignOpen}
        onClose={() => setReassignOpen(false)}
        title="Reassign Task"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setReassignOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={assignMutation.isPending}
              disabled={!newAssigneeId}
              onClick={() => void handleReassign()}
            >
              Reassign
            </Button>
          </>
        }
      >
        <Select
          label="Select eligible employee"
          required
          placeholder="Choose active employee"
          value={newAssigneeId}
          onChange={(e) => setNewAssigneeId(e.target.value)}
          options={employeeOptions}
        />
      </Modal>

      <Modal
        open={Boolean(previewUrl)}
        onClose={() => setPreviewUrl(null)}
        title="Proof Photo Preview"
        size="lg"
      >
        {previewUrl && (
          <AuthenticatedImage
            url={previewUrl}
            alt="Full proof photo"
            className={styles.fullPreview}
          />
        )}
      </Modal>
    </div>
  );
}
