import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  CalendarCheck2,
  Pencil,
  Plus,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { ErrorState, Skeleton } from "../../../components/feedback/Feedback";
import { ConfirmDialog, Modal } from "../../../components/feedback/Modal";
import { PageHeader } from "../../../components/navigation/PageHeader";
import {
  DataTable,
  type TableColumn,
} from "../../../components/table/DataTable";
import { Avatar } from "../../../components/ui/Avatar";
import {
  Badge,
  DerivedOverdueBadge,
  PriorityBadge,
  StatusBadge,
  type AttendanceStatus,
  type TaskStatus,
} from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card, InfoCard } from "../../../components/ui/Card";
import { isApiError } from "../../../services/apiError";
import { useAttendanceList } from "../../attendance/hooks/useAttendance";
import type { AttendanceRecord } from "../../attendance/types/attendance.types";
import { TaskFormModal } from "../../tasks/components/TaskFormModal";
import { useTasksList } from "../../tasks/hooks/useTasks";
import type { TaskItem } from "../../tasks/types/task.types";
import { EditEmployeeModal } from "../components/EmployeeFormModal";
import {
  useEmployeeDetails,
  useEmployeePerformance,
  useResetEmployeeDevice,
  useToggleEmployeeStatus,
} from "../hooks/useEmployees";
import styles from "./EmployeeDetailsPage.module.css";

type HistoryFilter = "all" | "overdue" | "in_progress" | "completed";

export function EmployeeDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const employeeId = Number(id);

  const detailQuery = useEmployeeDetails(employeeId);
  const perfQuery = useEmployeePerformance(employeeId);
  const tasksQuery = useTasksList({ assigned_to: employeeId, limit: 100 });
  const resetDeviceMutation = useResetEmployeeDevice();
  const toggleStatusMutation = useToggleEmployeeStatus();

  const [editOpen, setEditOpen] = useState(false);
  const [resetDeviceOpen, setResetDeviceOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);
  const [taskFilter, setTaskFilter] = useState<HistoryFilter>("all");
  const [assignTaskOpen, setAssignTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  const historyQuery = useAttendanceList(
    {
      user_id: employeeId,
      page: historyPage,
      limit: 10,
    },
    { enabled: historyOpen && Number.isInteger(employeeId) && employeeId > 0 }
  );

  const emp = detailQuery.data?.data;
  const perf = perfQuery.data?.data.employee;

  const allEmployeeTasks = useMemo(
    () => tasksQuery.data?.data.items ?? [],
    [tasksQuery.data?.data.items]
  );

  const taskCounts = useMemo(() => {
    let overdue = 0;
    let inProgress = 0;
    let completed = 0;
    for (const t of allEmployeeTasks) {
      if (t.status === "approved") completed += 1;
      else if (t.status === "in_progress") inProgress += 1;
      if (
        t.is_overdue &&
        t.status !== "submitted" &&
        t.status !== "approved"
      ) {
        overdue += 1;
      }
    }
    return {
      all: allEmployeeTasks.length,
      overdue,
      inProgress,
      completed,
      open: allEmployeeTasks.length - completed,
    };
  }, [allEmployeeTasks]);

  const filteredTasks = useMemo(() => {
    return allEmployeeTasks.filter((t) => {
      if (taskFilter === "overdue") {
        return (
          t.is_overdue && t.status !== "submitted" && t.status !== "approved"
        );
      }
      if (taskFilter === "in_progress") return t.status === "in_progress";
      if (taskFilter === "completed") return t.status === "approved";
      return true;
    });
  }, [allEmployeeTasks, taskFilter]);

  if (detailQuery.isPending) {
    return (
      <div className={styles.page}>
        <Skeleton width="35%" height={32} />
        <Skeleton height={240} />
      </div>
    );
  }

  if (detailQuery.isError || !emp) {
    return (
      <Card>
        <ErrorState
          message={
            isApiError(detailQuery.error)
              ? detailQuery.error.message
              : "Employee record could not be loaded."
          }
          onRetry={() => void detailQuery.refetch()}
        />
      </Card>
    );
  }

  const handleResetDevice = async () => {
    try {
      await resetDeviceMutation.mutateAsync(emp.id);
      toast.success("Device binding cleared.");
      setResetDeviceOpen(false);
    } catch (err) {
      toast.error(
        isApiError(err) ? err.message : "Unable to reset device binding."
      );
    }
  };

  const handleToggleStatus = async () => {
    try {
      await toggleStatusMutation.mutateAsync({
        id: emp.id,
        isActive: !emp.is_active,
      });
      toast.success(
        emp.is_active
          ? "Employee account deactivated."
          : "Employee account activated."
      );
      setStatusOpen(false);
    } catch (err) {
      toast.error(
        isApiError(err) ? err.message : "Unable to update account status."
      );
    }
  };

  const taskColumns: TableColumn<TaskItem>[] = [
    {
      key: "task",
      header: "Task",
      render: (t) => {
        const isOver =
          t.is_overdue && t.status !== "submitted" && t.status !== "approved";
        const cellClass = [
          styles.taskCell,
          isOver
            ? styles.taskOverdue
            : t.status === "approved"
              ? styles.taskDone
              : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <div className={cellClass}>
            <div className={styles.taskTitle}>{t.title}</div>
            <div className={styles.taskMeta}>#TSK-{t.id}</div>
          </div>
        );
      },
    },
    {
      key: "priority",
      header: "Priority",
      render: (t) => <PriorityBadge priority={t.priority} />,
    },
    {
      key: "deadline",
      header: "Deadline",
      render: (t) => {
        const isOver =
          t.is_overdue && t.status !== "submitted" && t.status !== "approved";
        return (
          <div style={{ display: "grid", gap: 4 }}>
            <span className="tabular-nums" style={{ fontSize: "var(--text-xs)" }}>
              {new Date(t.due_at).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
              })}
              ,{" "}
              {new Date(t.due_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            {isOver && <DerivedOverdueBadge />}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (t) =>
        t.status !== "rejected" ? (
          <StatusBadge
            status={t.status as TaskStatus}
            labelOverride={
              t.status === "approved"
                ? "Completed"
                : t.status === "submitted"
                  ? "Pending proof"
                  : undefined
            }
          />
        ) : (
          <Badge label="Released" tone="neutral" />
        ),
    },
  ];

  return (
    <div className={styles.page}>
      <PageHeader
        title={emp.name}
        description={`${emp.employee_code ?? "—"} · ${emp.designation ?? "Employee"}`}
        backTo="/employees"
        backLabel="Back to Employees"
        breadcrumbs={[
          { label: "Admin", to: "/dashboard" },
          { label: "Employees", to: "/employees" },
          { label: emp.employee_code ?? `#${emp.id}` },
        ]}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<CalendarCheck2 size={14} />}
              onClick={() => {
                setHistoryPage(1);
                setHistoryOpen(true);
              }}
            >
              View Attendance History
            </Button>
            <Button
              variant={emp.is_active ? "destructive" : "primary"}
              size="sm"
              onClick={() => setStatusOpen(true)}
            >
              {emp.is_active ? "Deactivate" : "Activate"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Pencil size={14} />}
              onClick={() => setEditOpen(true)}
            >
              Edit profile
            </Button>
          </>
        }
      />

      <div className={styles.layout}>
        {/* Left column */}
        <div className={styles.leftCol}>
          <section className={styles.heroCard}>
            <div className={styles.heroTop}>
              <Avatar name={emp.name} size="lg" />
              <div>
                <h2 className={styles.heroName}>{emp.name}</h2>
                <p className={styles.heroSub}>
                  {emp.designation ?? "Employee"}
                </p>
                <div style={{ marginTop: 6 }}>
                  <Badge
                    label={emp.is_active ? "Active" : "Inactive"}
                    tone={emp.is_active ? "success" : "neutral"}
                    dot
                  />
                </div>
              </div>
            </div>

            <div className={styles.heroStats}>
              <div>
                <div className={styles.heroStatVal}>
                  {perf ? perf.present_days : "—"}
                </div>
                <div className={styles.heroStatLabel}>Present days</div>
              </div>
              <div>
                <div className={styles.heroStatVal}>
                  {taskCounts.completed}
                </div>
                <div className={styles.heroStatLabel}>Completed</div>
              </div>
              <div>
                <div className={styles.heroStatVal}>{taskCounts.open}</div>
                <div className={styles.heroStatLabel}>Open tasks</div>
              </div>
            </div>
          </section>

          <InfoCard
            title="Profile & contact"
            headerAction={
              <Button variant="ghost" size="sm" onClick={() => setEditOpen(true)}>
                Edit
              </Button>
            }
            items={[
              { label: "Employee ID", value: emp.employee_code ?? "—" },
              { label: "Work email", value: emp.email },
              { label: "Phone number", value: emp.phone ?? "Not set" },
              {
                label: "First-login password",
                value: emp.must_change_password ? (
                  <Badge label="Change required" tone="warning" />
                ) : (
                  <Badge label="Completed" tone="success" />
                ),
              },
            ]}
          />

          <Card title="Registered device">
            <div className={styles.deviceBox}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Smartphone size={18} color="var(--color-primary)" />
                <strong style={{ fontSize: "var(--text-sm)" }}>
                  {emp.has_device_registered
                    ? "Verified · Bound"
                    : "Not Bound"}
                </strong>
              </span>
              <Badge
                label={emp.has_device_registered ? "Bound" : "Unbound"}
                tone={emp.has_device_registered ? "accent" : "neutral"}
              />
            </div>
            <p className={styles.deviceNote}>
              Resetting clears the device binding so {emp.name.split(" ")[0]}{" "}
              can sign in on a replacement phone.
            </p>
            <Button
              variant="outline"
              size="sm"
              fullWidth
              disabled={!emp.has_device_registered}
              leftIcon={<RotateCcw size={14} />}
              onClick={() => setResetDeviceOpen(true)}
            >
              Reset device binding
            </Button>
          </Card>
        </div>

        {/* Right column: Task history matching design reference */}
        <div className={styles.rightCol}>
          <DataTable
            columns={taskColumns}
            data={filteredTasks}
            rowKey={(t) => t.id}
            loading={tasksQuery.isPending}
            error={
              tasksQuery.isError
                ? isApiError(tasksQuery.error)
                  ? tasksQuery.error.message
                  : "Unable to load task history."
                : null
            }
            onRetry={() => void tasksQuery.refetch()}
            emptyTitle="No tasks found"
            emptyDescription={`No tasks match the selected filter for ${emp.name}.`}
            toolbar={
              <div style={{ width: "100%", display: "grid", gap: "var(--space-3)" }}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "var(--space-3)",
                  }}
                >
                  <div>
                    <h2 style={{ fontSize: "var(--text-md)", color: "var(--color-primary)" }}>
                      Task history
                    </h2>
                    <p style={{ fontSize: "var(--text-xs)", color: "var(--color-text-secondary)", marginTop: 2 }}>
                      Recent and active assignments for {emp.name}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    leftIcon={<Plus size={14} />}
                    onClick={() => setAssignTaskOpen(true)}
                  >
                    Assign task
                  </Button>
                </div>

                <div className={styles.filterPills} role="group" aria-label="Task history filter">
                  {(
                    [
                      { key: "all", label: `All (${taskCounts.all})` },
                      { key: "overdue", label: `Overdue (${taskCounts.overdue})` },
                      {
                        key: "in_progress",
                        label: `In Progress (${taskCounts.inProgress})`,
                      },
                      {
                        key: "completed",
                        label: `Completed (${taskCounts.completed})`,
                      },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => setTaskFilter(p.key)}
                      className={`${styles.pill} ${
                        taskFilter === p.key ? styles.pillActive : ""
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            }
            rowActions={(t) => (
              <div className={styles.actionsInline}>
                {t.status !== "approved" && t.status !== "in_progress" ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingTask(t)}
                  >
                    Edit
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(`/tasks/${t.id}`)}
                  >
                    View
                  </Button>
                )}
              </div>
            )}
          />
        </div>
      </div>

      <EditEmployeeModal
        open={editOpen}
        employee={emp}
        onClose={() => setEditOpen(false)}
        onUpdated={() => toast.success("Employee details updated.")}
      />

      <TaskFormModal
        open={assignTaskOpen}
        defaultAssigneeId={emp.id}
        lockAssignee
        titleOverride={`Assign Task to ${emp.name}`}
        onClose={() => setAssignTaskOpen(false)}
        onSaved={(msg) => toast.success(msg)}
      />

      <TaskFormModal
        open={Boolean(editingTask)}
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSaved={(msg) => toast.success(msg)}
      />

      <ConfirmDialog
        open={resetDeviceOpen}
        onClose={() => setResetDeviceOpen(false)}
        onConfirm={() => void handleResetDevice()}
        loading={resetDeviceMutation.isPending}
        title="Reset employee device binding?"
        description={`This will clear ${emp.name}'s registered device and push notification tokens. They will bind their next phone upon login.`}
        confirmLabel="Reset device"
        destructive
      />

      <ConfirmDialog
        open={statusOpen}
        onClose={() => setStatusOpen(false)}
        onConfirm={() => void handleToggleStatus()}
        loading={toggleStatusMutation.isPending}
        destructive={emp.is_active}
        title={
          emp.is_active
            ? "Deactivate employee account?"
            : "Activate employee account?"
        }
        description={
          emp.is_active
            ? `${emp.name} will lose access to the mobile app immediately. Historical tasks and attendance records remain intact.`
            : `${emp.name} will regain access to the WorkSphere mobile app.`
        }
        confirmLabel={emp.is_active ? "Deactivate" : "Activate"}
      />

      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={`${emp.name} — Attendance History`}
        description={`${emp.employee_code ?? "—"} · Recorded check-in & check-out history`}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setHistoryOpen(false)}>
            Close
          </Button>
        }
      >
        <DataTable
          columns={
            [
              {
                key: "date",
                header: "Date",
                render: (r) => <span className="tabular-nums">{r.date}</span>,
              },
              {
                key: "in",
                header: "Check-in",
                render: (r) => (
                  <span className="tabular-nums">
                    {r.check_in_time
                      ? new Date(r.check_in_time).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </span>
                ),
              },
              {
                key: "out",
                header: "Check-out",
                render: (r) => (
                  <span className="tabular-nums">
                    {r.check_out_time
                      ? new Date(r.check_out_time).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </span>
                ),
              },
              {
                key: "hours",
                header: "Hours",
                align: "right",
                render: (r) => (
                  <span className="tabular-nums">
                    {r.working_hours != null ? `${r.working_hours}h` : "—"}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (r) => (
                  <StatusBadge
                    status={r.status.toLowerCase() as AttendanceStatus}
                  />
                ),
              },
            ] as TableColumn<AttendanceRecord>[]
          }
          data={historyQuery.data?.data.items ?? []}
          rowKey={(r) => r.id}
          loading={historyQuery.isPending}
          error={
            historyQuery.isError
              ? isApiError(historyQuery.error)
                ? historyQuery.error.message
                : "Unable to load attendance history."
              : null
          }
          onRetry={() => void historyQuery.refetch()}
          emptyTitle="No attendance records yet"
          emptyDescription={`${emp.name} has no recorded attendance history yet.`}
          pagination={
            historyQuery.data?.data.pagination
              ? {
                  page: historyQuery.data.data.pagination.page,
                  totalPages: historyQuery.data.data.pagination.total_pages,
                  totalItems: historyQuery.data.data.pagination.total,
                  onPageChange: setHistoryPage,
                }
              : undefined
          }
        />
      </Modal>
    </div>
  );
}
