import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { ClipboardCheck, UserCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Alert } from "../../../components/feedback/Feedback";
import { Modal } from "../../../components/feedback/Modal";
import { SearchInput, Select } from "../../../components/forms/FormControls";
import { PageHeader } from "../../../components/navigation/PageHeader";
import {
  DataTable,
  type TableColumn,
} from "../../../components/table/DataTable";
import { Avatar } from "../../../components/ui/Avatar";
import {
  Badge,
  PriorityBadge,
  RejectionBadge,
  StatusBadge,
} from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Tabs } from "../../../components/ui/Tabs";
import { isApiError } from "../../../services/apiError";
import { useEmployeesList } from "../../employees/hooks/useEmployees";
import { useAssignTask, useTasksList } from "../hooks/useTasks";
import type { TaskItem, TaskPriority } from "../types/task.types";
import styles from "./TaskReviewsPage.module.css";

type ReviewTab = "submitted" | "rejections";

export function TaskReviewsPage() {
  const navigate = useNavigate();

  const [tab, setTab] = useState<ReviewTab>("submitted");
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("");
  const [assignedTo, setAssignedTo] = useState("");

  const [reassignTarget, setReassignTarget] = useState<TaskItem | null>(null);
  const [newAssigneeId, setNewAssigneeId] = useState("");
  const [reassignError, setReassignError] = useState<string | null>(null);

  const submittedQuery = useTasksList({
    status: "submitted",
    search,
    priority: priority ? (priority as TaskPriority) : undefined,
    assigned_to: assignedTo ? Number(assignedTo) : undefined,
    limit: 100,
  });

  const allTasksQuery = useTasksList({ limit: 100 });
  const employeesQuery = useEmployeesList({
    is_active: "true",
    limit: 100,
    sort_by: "name",
  });
  const assignMutation = useAssignTask();

  const submittedItems = submittedQuery.data?.data.items ?? [];

  const rejectionItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (allTasksQuery.data?.data.items ?? []).filter((t) => {
      const isRej =
        t.rejection_status !== "none" || t.status === "rejected";
      if (!isRej) return false;
      if (priority && t.priority !== priority) return false;
      if (assignedTo && String(t.assigned_to) !== assignedTo) return false;
      if (q && !t.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allTasksQuery.data?.data.items, search, priority, assignedTo]);

  const submittedColumns: TableColumn<TaskItem>[] = [
    {
      key: "title",
      header: "Task",
      render: (t) => (
        <div>
          <div className={styles.taskTitle}>{t.title}</div>
          <div className={styles.taskMeta}>#TSK-{t.id}</div>
        </div>
      ),
    },
    {
      key: "employee",
      header: "Employee",
      render: (t) => (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <Avatar name={t.assigned_to_name ?? "Employee"} size="sm" />
          <span>{t.assigned_to_name ?? `#${t.assigned_to}`}</span>
        </span>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (t) => <PriorityBadge priority={t.priority} />,
    },
    {
      key: "due",
      header: "Original Deadline",
      render: (t) => (
        <span className="tabular-nums">
          {new Date(t.due_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: () => <StatusBadge status="submitted" labelOverride="Awaiting review" />,
    },
  ];

  const rejectionColumns: TableColumn<TaskItem>[] = [
    {
      key: "title",
      header: "Task",
      render: (t) => (
        <div>
          <div className={styles.taskTitle}>{t.title}</div>
          <div className={styles.taskMeta}>#TSK-{t.id}</div>
        </div>
      ),
    },
    {
      key: "employee",
      header: "Employee",
      render: (t) =>
        t.assigned_to ? (
          <span>{t.assigned_to_name ?? `#${t.assigned_to}`}</span>
        ) : (
          <Badge label="Released (Unassigned)" tone="neutral" />
        ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (t) => <PriorityBadge priority={t.priority} />,
    },
    {
      key: "rejection",
      header: "Request Status",
      render: (t) =>
        t.rejection_status !== "none" ? (
          <RejectionBadge status={t.rejection_status} />
        ) : (
          <Badge label="Rejection Approved" tone="neutral" />
        ),
    },
  ];

  const handleReassign = async () => {
    if (!reassignTarget || !newAssigneeId) {
      setReassignError("Please select an active employee.");
      return;
    }
    setReassignError(null);
    try {
      await assignMutation.mutateAsync({
        id: reassignTarget.id,
        assignedTo: Number(newAssigneeId),
        note: "Reassigned after approved rejection",
      });
      toast.success("Task reassigned successfully.");
      setReassignTarget(null);
      setNewAssigneeId("");
    } catch (err) {
      setReassignError(
        isApiError(err) ? err.message : "Unable to reassign task."
      );
    }
  };

  const employeeOptions = (employeesQuery.data?.data.items ?? []).map((e) => ({
    value: String(e.id),
    label: `${e.name} (${e.employee_code ?? `#${e.id}`})`,
  }));

  return (
    <div className={styles.page}>
      <PageHeader
        title="Task Reviews"
        description="Review submitted tasks for approval and decide employee rejection requests."
        breadcrumbs={[
          { label: "Admin", to: "/dashboard" },
          { label: "Task Reviews" },
        ]}
      />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          {
            key: "submitted",
            label: "Submitted Tasks",
            count: submittedItems.length,
          },
          {
            key: "rejections",
            label: "Rejection Requests",
            count: rejectionItems.length,
          },
        ]}
      />

      {tab === "submitted" ? (
        <DataTable
          columns={submittedColumns}
          data={submittedItems}
          rowKey={(t) => t.id}
          loading={submittedQuery.isPending}
          error={
            submittedQuery.isError
              ? isApiError(submittedQuery.error)
                ? submittedQuery.error.message
                : "Unable to load submitted tasks."
              : null
          }
          onRetry={() => void submittedQuery.refetch()}
          emptyTitle="No submitted tasks waiting"
          emptyDescription="Tasks submitted by employees for review will appear here."
          toolbar={
            <div className={styles.toolbar}>
              <div className={styles.searchBox}>
                <SearchInput
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onClear={() => setSearch("")}
                  placeholder="Search task title..."
                />
              </div>
              <div className={styles.selectBox}>
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  options={[
                    { value: "", label: "All priorities" },
                    { value: "High", label: "High" },
                    { value: "Medium", label: "Medium" },
                    { value: "Low", label: "Low" },
                  ]}
                  aria-label="Filter by priority"
                />
              </div>
              <div className={styles.selectBox}>
                <Select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  options={[
                    { value: "", label: "All employees" },
                    ...(employeesQuery.data?.data.items ?? []).map((e) => ({
                      value: String(e.id),
                      label: e.name,
                    })),
                  ]}
                  aria-label="Filter by employee"
                />
              </div>
            </div>
          }
          rowActions={(t) => (
            <Button
              size="sm"
              leftIcon={<ClipboardCheck size={14} />}
              onClick={() => navigate(`/task-reviews/${t.id}`)}
            >
              Review
            </Button>
          )}
        />
      ) : (
        <DataTable
          columns={rejectionColumns}
          data={rejectionItems}
          rowKey={(t) => t.id}
          loading={allTasksQuery.isPending}
          error={
            allTasksQuery.isError
              ? isApiError(allTasksQuery.error)
                ? allTasksQuery.error.message
                : "Unable to load rejection requests."
              : null
          }
          onRetry={() => void allTasksQuery.refetch()}
          emptyTitle="No rejection requests"
          emptyDescription="Pending and decided employee task rejection requests will appear here."
          toolbar={
            <div className={styles.toolbar}>
              <div className={styles.searchBox}>
                <SearchInput
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onClear={() => setSearch("")}
                  placeholder="Search task title..."
                />
              </div>
              <div className={styles.selectBox}>
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  options={[
                    { value: "", label: "All priorities" },
                    { value: "Medium", label: "Medium" },
                    { value: "Low", label: "Low" },
                  ]}
                  aria-label="Filter by priority"
                />
              </div>
            </div>
          }
          rowActions={(t) => (
            <div className={styles.actionsRow}>
              <Button
                variant={t.rejection_status === "pending" ? "primary" : "ghost"}
                size="sm"
                onClick={() => navigate(`/task-reviews/${t.id}`)}
              >
                {t.rejection_status === "pending" ? "Review" : "View"}
              </Button>
              {t.status === "rejected" && (
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<UserCheck size={14} />}
                  onClick={() => {
                    setReassignTarget(t);
                    setNewAssigneeId("");
                    setReassignError(null);
                  }}
                >
                  Reassign
                </Button>
              )}
            </div>
          )}
        />
      )}

      <Modal
        open={Boolean(reassignTarget)}
        onClose={() => setReassignTarget(null)}
        title="Reassign Task"
        description={
          reassignTarget
            ? `Assign "${reassignTarget.title}" to another eligible employee. Rejection history is preserved.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setReassignTarget(null)}
              disabled={assignMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              loading={assignMutation.isPending}
              onClick={() => void handleReassign()}
            >
              Reassign
            </Button>
          </>
        }
      >
        <div style={{ display: "grid", gap: "var(--space-3)" }}>
          {reassignError && <Alert tone="error">{reassignError}</Alert>}
          <Select
            label="Select employee"
            required
            placeholder="Choose active employee"
            value={newAssigneeId}
            onChange={(e) => setNewAssigneeId(e.target.value)}
            options={employeeOptions}
          />
        </div>
      </Modal>
    </div>
  );
}
