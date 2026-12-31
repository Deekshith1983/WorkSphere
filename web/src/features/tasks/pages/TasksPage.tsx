import { useState } from "react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  MapPin,
  Pencil,
  Plus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  SearchInput,
  Select,
} from "../../../components/forms/FormControls";
import { PageHeader } from "../../../components/navigation/PageHeader";
import {
  DataTable,
  type TableColumn,
} from "../../../components/table/DataTable";
import { Avatar } from "../../../components/ui/Avatar";
import {
  DerivedOverdueBadge,
  PriorityBadge,
  RejectionBadge,
  StatusBadge,
  type TaskStatus,
} from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { StatCard } from "../../../components/ui/Card";
import { isApiError } from "../../../services/apiError";
import { useDashboardOverview } from "../../dashboard/hooks/useDashboard";
import { useEmployeesList } from "../../employees/hooks/useEmployees";
import { TaskFormModal } from "../components/TaskFormModal";
import { useTasksList } from "../hooks/useTasks";
import type {
  TaskItem,
  TaskLifecycleStatus,
  TaskPriority,
} from "../types/task.types";
import styles from "./TasksPage.module.css";

type StatusPillKey = "all" | "overdue" | TaskLifecycleStatus;

export function TasksPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [statusPill, setStatusPill] = useState<StatusPillKey>("all");
  const [priority, setPriority] = useState<string>("");
  const [assignedTo, setAssignedTo] = useState<string>("");
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  const overviewQuery = useDashboardOverview();
  const taskCounts = overviewQuery.data?.data.tasks;

  const employeesQuery = useEmployeesList({ limit: 100, sort_by: "name" });

  const listQuery = useTasksList({
    search,
    status:
      statusPill !== "all" && statusPill !== "overdue"
        ? statusPill
        : undefined,
    overdue: statusPill === "overdue" ? "true" : undefined,
    priority: priority ? (priority as TaskPriority) : undefined,
    assigned_to: assignedTo ? Number(assignedTo) : undefined,
    page,
    limit: 10,
  });

  const items = (listQuery.data?.data.items ?? []).filter(
    (t) => t.issue_id == null
  );
  const pagination = listQuery.data?.data.pagination;

  const columns: TableColumn<TaskItem>[] = [
    {
      key: "title",
      header: "Task",
      render: (t) => (
        <div>
          <div className={styles.taskTitle}>{t.title}</div>
          <div className={styles.taskMeta}>
            #TSK-{t.id}
            {t.latitude != null && t.longitude != null ? (
              <span style={{ marginLeft: 8, display: "inline-flex", alignItems: "center", gap: 3 }}>
                <MapPin size={11} /> {t.radius_m ?? 0}m radius
              </span>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: "assignee",
      header: "Assignee",
      render: (t) =>
        t.assigned_to_name ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Avatar name={t.assigned_to_name} size="sm" />
            <span>{t.assigned_to_name}</span>
          </span>
        ) : t.assigned_to ? (
          <span>Employee #{t.assigned_to}</span>
        ) : (
          <span style={{ color: "var(--color-text-secondary)", fontSize: "var(--text-xs)" }}>
            Unassigned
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
      header: "Deadline",
      render: (t) => (
        <div className="tabular-nums">
          <div>{new Date(t.due_at).toLocaleDateString()}</div>
          <div className={styles.taskMeta}>
            Start: {t.start_date}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (t) => (
        <div className={styles.badgeGroup}>
          {t.status !== "rejected" && (
            <StatusBadge status={t.status as TaskStatus} />
          )}
          {t.is_overdue &&
            t.status !== "submitted" &&
            t.status !== "approved" && <DerivedOverdueBadge />}
          <RejectionBadge status={t.rejection_status} />
        </div>
      ),
    },
  ];

  const activeCount = taskCounts
    ? taskCounts.assigned + taskCounts.accepted + taskCounts.in_progress
    : 0;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Tasks"
        description={
          taskCounts
            ? `${taskCounts.total} total tasks · ${activeCount} active · ${taskCounts.overdue} overdue`
            : "Create, assign, and monitor tasks across all sites."
        }
        breadcrumbs={[{ label: "Admin", to: "/dashboard" }, { label: "Tasks" }]}
        actions={
          <Button leftIcon={<Plus size={16} />} onClick={() => setCreateOpen(true)}>
            Create Task
          </Button>
        }
      />

      <section className={styles.kpiRow} aria-label="Task statistics">
        <StatCard
          label="Total Tasks"
          value={taskCounts?.total ?? 0}
          icon={<ClipboardList size={18} />}
          tone="primary"
          description={
            taskCounts
              ? `${taskCounts.assigned} assigned · ${taskCounts.accepted} accepted`
              : undefined
          }
        />
        <StatCard
          label="In Progress"
          value={taskCounts?.in_progress ?? 0}
          icon={<ClipboardList size={18} />}
          tone="accent"
          description={
            taskCounts ? `${taskCounts.submitted} awaiting review` : undefined
          }
        />
        <StatCard
          label="Overdue"
          value={taskCounts?.overdue ?? 0}
          icon={<Clock size={18} />}
          tone="error"
          description="Excludes submitted & approved"
        />
        <StatCard
          label="Approved"
          value={taskCounts?.approved ?? 0}
          icon={<CheckCircle2 size={18} />}
          tone="success"
          description="Completed & reviewed"
        />
      </section>

      <DataTable
        columns={columns}
        data={items}
        rowKey={(t) => t.id}
        loading={listQuery.isPending}
        error={
          listQuery.isError
            ? isApiError(listQuery.error)
              ? listQuery.error.message
              : "Unable to load tasks."
            : null
        }
        onRetry={() => void listQuery.refetch()}
        emptyTitle="No tasks found"
        emptyDescription="Try clearing filters or create a new task."
        emptyAction={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            Create Task
          </Button>
        }
        toolbar={
          <div className={styles.toolbar}>
            <div className={styles.filterLine}>
              <div className={styles.searchBox}>
                <SearchInput
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  onClear={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  placeholder="Search task title or description..."
                />
              </div>
              <div className={styles.selectBox}>
                <Select
                  value={priority}
                  onChange={(e) => {
                    setPriority(e.target.value);
                    setPage(1);
                  }}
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
                  onChange={(e) => {
                    setAssignedTo(e.target.value);
                    setPage(1);
                  }}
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

            <div className={styles.pills} role="group" aria-label="Task status filter">
              {(
                [
                  { key: "all", label: `All (${taskCounts?.total ?? 0})` },
                  { key: "assigned", label: `Assigned (${taskCounts?.assigned ?? 0})` },
                  { key: "accepted", label: `Accepted (${taskCounts?.accepted ?? 0})` },
                  { key: "in_progress", label: `In Progress (${taskCounts?.in_progress ?? 0})` },
                  { key: "submitted", label: `Submitted (${taskCounts?.submitted ?? 0})` },
                  { key: "approved", label: `Approved (${taskCounts?.approved ?? 0})` },
                  { key: "overdue", label: `Overdue (${taskCounts?.overdue ?? 0})` },
                ] as Array<{ key: StatusPillKey; label: string }>
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => {
                    setStatusPill(pill.key);
                    setPage(1);
                  }}
                  className={`${styles.pill} ${
                    statusPill === pill.key ? styles.pillActive : ""
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>
        }
        pagination={
          pagination
            ? {
                page: pagination.page,
                totalPages: pagination.total_pages,
                totalItems: pagination.total,
                onPageChange: setPage,
              }
            : undefined
        }
        rowActions={(t) => (
          <div className={styles.actionsRow}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Eye size={14} />}
              onClick={() => navigate(`/tasks/${t.id}`)}
            >
              View
            </Button>
            {t.status !== "approved" && t.status !== "in_progress" && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Pencil size={13} />}
                onClick={() => setEditingTask(t)}
              >
                Edit
              </Button>
            )}
          </div>
        )}
      />

      <TaskFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={(msg) => toast.success(msg)}
      />

      <TaskFormModal
        open={Boolean(editingTask)}
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSaved={(msg) => toast.success(msg)}
      />
    </div>
  );
}
