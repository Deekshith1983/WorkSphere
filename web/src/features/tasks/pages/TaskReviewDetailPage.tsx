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
import { TaskFormModal } from "../components/TaskFormModal";
import {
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

  const [approveOpen, setApproveOpen] = useState(false);
  const [changesOpen, setChangesOpen] = useState(false);
  const [changesNote, setChangesNote] = useState("");
  const [changesDueAt, setChangesDueAt] = useState("");
  const [changesError, setChangesError] = useState<string | null>(null);

  const [rejectDecision, setRejectDecision] = useState<"approve" | "deny" | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [justReleasedEmployeeId, setJustReleasedEmployeeId] = useState<number | null>(null);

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
  const canAssign = task.status === "rejected";

  const rejectedEmployeeIds = Array.from(
    new Set(
      [
        ...task.updates
          .filter(
            (u) =>
              u.status === "rejection_approved" ||
              u.update_type === "rejection_approved"
          )
          .map((u) => u.user_id),
        ...(justReleasedEmployeeId ? [justReleasedEmployeeId] : []),
      ].filter((uid) => Number.isInteger(uid) && uid > 0)
    )
  );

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
      const previousEmployeeId = task.assigned_to;
      await rejectionMutation.mutateAsync({
        id: task.id,
        decision: rejectDecision,
        note: rejectNote.trim() || undefined,
      });
      if (rejectDecision === "approve") {
        toast.success(
          "Rejection approved. Please assign this task to another employee."
        );
        setJustReleasedEmployeeId(previousEmployeeId || null);
        setRejectDecision(null);
        setRejectNote("");
        setAssignModalOpen(true);
      } else {
        toast.success("Rejection denied. Employee remains assigned.");
        setRejectDecision(null);
        setRejectNote("");
      }
    } catch (err) {
      toast.error(
        isApiError(err) ? err.message : "Unable to save rejection decision."
      );
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title={task.title}
        description={`#TSK-${task.id} · Review & Decision`}
        backTo="/task-reviews"
        backLabel="Back to Task Reviews"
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
            {canAssign && (
              <Button
                size="sm"
                leftIcon={<UserCheck size={14} />}
                onClick={() => setAssignModalOpen(true)}
              >
                Assign task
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

      <TaskFormModal
        open={assignModalOpen}
        task={task}
        excludedEmployeeIds={rejectedEmployeeIds}
        titleOverride="Assign Task"
        onClose={() => setAssignModalOpen(false)}
        onSaved={() => {
          toast.success("Task assigned to employee.");
          navigate(`/tasks/${task.id}`);
        }}
      />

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
