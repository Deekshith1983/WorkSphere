import { useState } from "react";
import { format } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Plus,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../../components/feedback/Feedback";
import { PageHeader } from "../../../components/navigation/PageHeader";
import { Avatar } from "../../../components/ui/Avatar";
import {
  Badge,
  DerivedOverdueBadge,
  PriorityBadge,
  StatusBadge,
  type IssueStatus,
  type TaskStatus,
} from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card, StatCard } from "../../../components/ui/Card";
import { isApiError } from "../../../services/apiError";
import { useAuthStore } from "../../auth/store/authStore";
import {
  useDashboardOverview,
  useDashboardTaskSummary,
  useRecentEmployees,
  useRecentIssues,
  useRecentTasks,
} from "../hooks/useDashboard";
import type { DashboardPeriod } from "../types/dashboard.types";
import styles from "./DashboardPage.module.css";

const PERIOD_OPTIONS: Array<{ key: DashboardPeriod; label: string }> = [
  { key: "all", label: "All time" },
  { key: "today", label: "Today" },
  { key: "week", label: "Last 7 days" },
  { key: "month", label: "This month" },
  { key: "custom", label: "Custom" },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [period, setPeriod] = useState<DashboardPeriod>("month");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const overviewQuery = useDashboardOverview();
  const taskSummaryQuery = useDashboardTaskSummary(period, fromDate, toDate);
  const employeesQuery = useRecentEmployees();
  const tasksQuery = useRecentTasks();
  const issuesQuery = useRecentIssues();

  const overview = overviewQuery.data?.data;
  const taskChartSource = taskSummaryQuery.data?.data ?? overview?.tasks;

  const todayFormatted = format(new Date(), "EEEE, d MMMM yyyy");
  const adminFirstName = user?.name?.split(" ")[0] ?? "Admin";

  const attendancePct =
    overview && overview.attendance_today.total_active_employees > 0
      ? Math.round(
          (overview.attendance_today.present /
            overview.attendance_today.total_active_employees) *
            1000,
        ) / 10
      : 0;

  const activeTasksCount = overview
    ? overview.tasks.assigned +
      overview.tasks.accepted +
      overview.tasks.in_progress
    : 0;

  const openIssuesCount = overview
    ? Math.max(
        0,
        overview.issues.total -
          (overview.issues.completed +
            overview.issues.resolved +
            overview.issues.closed),
      )
    : 0;

  const taskBarData = taskChartSource
    ? [
        { name: "Assigned", value: taskChartSource.assigned, color: "#315B91" },
        { name: "Accepted", value: taskChartSource.accepted, color: "#18A999" },
        {
          name: "In Progress",
          value: taskChartSource.in_progress,
          color: "#D99024",
        },
        {
          name: "Submitted",
          value: taskChartSource.submitted,
          color: "#172B4D",
        },
        { name: "Approved", value: taskChartSource.approved, color: "#16865C" },
      ]
    : [];

  const issueDonutData = overview
    ? [
        {
          name: "Reported",
          value: overview.issues.reported,
          color: "#D99024",
        },
        {
          name: "Assigned",
          value: overview.issues.assigned,
          color: "#315B91",
        },
        {
          name: "In Progress",
          value: overview.issues.in_progress,
          color: "#18A999",
        },
        {
          name: "Completed",
          value:
            overview.issues.completed +
            overview.issues.resolved +
            overview.issues.closed,
          color: "#16865C",
        },
      ]
    : [];

  const handleRefreshAll = () => {
    void overviewQuery.refetch();
    void taskSummaryQuery.refetch();
    void employeesQuery.refetch();
    void tasksQuery.refetch();
    void issuesQuery.refetch();
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title={`Welcome, ${adminFirstName}`}
        description={`${todayFormatted} · Live workforce operations overview`}
        breadcrumbs={[{ label: "Admin" }, { label: "Dashboard" }]}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              loading={overviewQuery.isFetching || taskSummaryQuery.isFetching}
              leftIcon={<RefreshCw size={14} />}
              onClick={handleRefreshAll}
            >
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<UserPlus size={14} />}
              onClick={() => navigate("/employees")}
            >
              Employees
            </Button>
            <Button
              size="sm"
              leftIcon={<Plus size={14} />}
              onClick={() => navigate("/tasks")}
            >
              Create Task
            </Button>
          </>
        }
      />

      {overviewQuery.isError ? (
        <Card>
          <ErrorState
            message={
              isApiError(overviewQuery.error)
                ? overviewQuery.error.message
                : "Unable to load dashboard metrics."
            }
            onRetry={() => void overviewQuery.refetch()}
          />
        </Card>
      ) : (
        <>
          {/* Primary KPI Cards */}
          <section
            className={styles.kpiGrid}
            aria-label="Key workforce metrics"
          >
            {overviewQuery.isPending || !overview ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}>
                  <Skeleton width="55%" height={14} />
                  <div style={{ marginTop: 12 }}>
                    <Skeleton width="35%" height={28} />
                  </div>
                </Card>
              ))
            ) : (
              <>
                <button
                  type="button"
                  className={styles.clickableCard}
                  onClick={() => navigate("/employees")}
                >
                  <StatCard
                    label="Active Employees"
                    value={overview.employees.active}
                    icon={<Users size={20} />}
                    tone="primary"
                    description={`${overview.employees.total} total · ${overview.employees.inactive} inactive`}
                  />
                </button>
                <button
                  type="button"
                  className={styles.clickableCard}
                  onClick={() => navigate("/attendance")}
                >
                  <StatCard
                    label="Attendance Today"
                    value={`${attendancePct}%`}
                    icon={<CalendarCheck2 size={20} />}
                    tone="success"
                    description={`${overview.attendance_today.present} present · ${overview.attendance_today.incomplete} incomplete`}
                  />
                </button>
                <button
                  type="button"
                  className={styles.clickableCard}
                  onClick={() => navigate("/tasks")}
                >
                  <StatCard
                    label="Active Tasks"
                    value={activeTasksCount}
                    icon={<ClipboardList size={20} />}
                    tone="accent"
                    description={`${overview.tasks.overdue} overdue · ${overview.tasks.awaiting_review} awaiting review`}
                  />
                </button>
                <button
                  type="button"
                  className={styles.clickableCard}
                  onClick={() => navigate("/issues")}
                >
                  <StatCard
                    label="Open Issues"
                    value={openIssuesCount}
                    icon={<AlertTriangle size={20} />}
                    tone="warning"
                    description={`${overview.issues.reported} reported · ${overview.issues.assigned} assigned`}
                  />
                </button>
              </>
            )}
          </section>

          {/* Secondary Operational KPIs */}
          {overview && (
            <section className={styles.kpiGrid} aria-label="Secondary metrics">
              <button
                type="button"
                className={styles.clickableCard}
                onClick={() => navigate("/task-reviews")}
              >
                <StatCard
                  label="Pending Reviews"
                  value={overview.tasks.awaiting_review}
                  icon={<ClipboardCheck size={20} />}
                  tone="primary"
                  description="Submitted tasks waiting for decision"
                />
              </button>
              <button
                type="button"
                className={styles.clickableCard}
                onClick={() => navigate("/tasks")}
              >
                <StatCard
                  label="Overdue Tasks"
                  value={overview.tasks.overdue}
                  icon={<Clock size={20} />}
                  tone="error"
                  description="Excludes submitted & approved tasks"
                />
              </button>
              <button
                type="button"
                className={styles.clickableCard}
                onClick={() => navigate("/attendance")}
              >
                <StatCard
                  label="Incomplete Today"
                  value={overview.attendance_today.incomplete}
                  icon={<CalendarCheck2 size={20} />}
                  tone="warning"
                  description="Checked in, awaiting check-out"
                />
              </button>
              <button
                type="button"
                className={styles.clickableCard}
                onClick={() => navigate("/attendance")}
              >
                <StatCard
                  label="Absent Today"
                  value={overview.attendance_today.absent}
                  icon={<Users size={20} />}
                  tone="error"
                  description={`${overview.attendance_today.upcoming} upcoming`}
                />
              </button>
            </section>
          )}

          {/* Task Period Filter + Charts */}
          <div className={styles.filterRow}>
            <div
              className={styles.periodPills}
              role="group"
              aria-label="Task chart period"
            >
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPeriod(opt.key)}
                  className={`${styles.periodBtn} ${
                    period === opt.key ? styles.periodBtnActive : ""
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {period === "custom" && (
              <div className={styles.customRange}>
                <input
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(e) => setFromDate(e.target.value)}
                  aria-label="From date"
                  style={{
                    height: 34,
                    padding: "0 10px",
                    borderRadius: "var(--radius-md)",
                    border: "var(--border-default)",
                  }}
                />
                <span
                  style={{
                    fontSize: "var(--text-xs)",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  to
                </span>
                <input
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(e) => setToDate(e.target.value)}
                  aria-label="To date"
                  style={{
                    height: 34,
                    padding: "0 10px",
                    borderRadius: "var(--radius-md)",
                    border: "var(--border-default)",
                  }}
                />
              </div>
            )}
          </div>

          <section className={styles.chartsGrid}>
            <Card
              title="Task Lifecycle Distribution"
              subtitle={
                taskSummaryQuery.data?.data.range
                  ? `${taskSummaryQuery.data.data.range.from_date} to ${taskSummaryQuery.data.data.range.to_date}`
                  : "Tasks across workflow statuses"
              }
            >
              {taskSummaryQuery.isPending && !taskChartSource ? (
                <Skeleton height={240} />
              ) : (
                <div className={styles.chartWrap}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={taskBarData}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#E3E8EF"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: "#697586" }}
                        axisLine={{ stroke: "#E3E8EF" }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: "#697586" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: "#F5F7FA" }}
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid #E3E8EF",
                          fontSize: 13,
                        }}
                      />
                      <Bar
                        dataKey="value"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={46}
                      >
                        {taskBarData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card
              title="Issue Status Mix"
              subtitle={
                overview
                  ? `${overview.issues.total} total reported issues`
                  : "Distribution by status"
              }
            >
              {!overview ? (
                <Skeleton height={200} />
              ) : (
                <div className={styles.donutWrap}>
                  <div className={styles.donutCanvas}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={issueDonutData.filter((d) => d.value > 0)}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={58}
                          outerRadius={82}
                          paddingAngle={2}
                          stroke="none"
                        >
                          {issueDonutData
                            .filter((d) => d.value > 0)
                            .map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className={styles.donutCenter}>
                      <span className={styles.donutTotal}>
                        {overview.issues.total}
                      </span>
                      <span className={styles.donutLabel}>Total</span>
                    </div>
                  </div>
                  <ul className={styles.legendList}>
                    {issueDonutData.map((d) => (
                      <li key={d.name} className={styles.legendItem}>
                        <span className={styles.legendLeft}>
                          <span
                            className={styles.legendDot}
                            style={{ backgroundColor: d.color }}
                          />
                          <span>{d.name}</span>
                        </span>
                        <span className={styles.legendValue}>{d.value}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </section>

          {/* Attendance & Employees Overview */}
          <section className={styles.twoCol}>
            <Card
              title="Today's Attendance"
              subtitle={overview ? `Date: ${overview.date}` : undefined}
              headerAction={
                <Button
                  variant="ghost"
                  size="sm"
                  rightIcon={<ArrowRight size={14} />}
                  onClick={() => navigate("/attendance")}
                >
                  View all
                </Button>
              }
            >
              {!overview ? (
                <Skeleton height={120} />
              ) : (
                <div className={styles.attendanceGrid}>
                  <div className={styles.attBox}>
                    <StatusBadge status="present" />
                    <span className={styles.attCount}>
                      {overview.attendance_today.present}
                    </span>
                  </div>
                  <div className={styles.attBox}>
                    <StatusBadge status="incomplete" />
                    <span className={styles.attCount}>
                      {overview.attendance_today.incomplete}
                    </span>
                  </div>
                  <div className={styles.attBox}>
                    <StatusBadge status="absent" />
                    <span className={styles.attCount}>
                      {overview.attendance_today.absent}
                    </span>
                  </div>
                  <div className={styles.attBox}>
                    <StatusBadge status="upcoming" />
                    <span className={styles.attCount}>
                      {overview.attendance_today.upcoming}
                    </span>
                  </div>
                </div>
              )}
            </Card>

            <Card
              title="Employee Overview"
              headerAction={
                <Button
                  variant="ghost"
                  size="sm"
                  rightIcon={<ArrowRight size={14} />}
                  onClick={() => navigate("/employees")}
                >
                  View all
                </Button>
              }
            >
              {overview && (
                <div className={styles.empStats}>
                  <span>
                    Total: <strong>{overview.employees.total}</strong>
                  </span>
                  <span>
                    Active: <strong>{overview.employees.active}</strong>
                  </span>
                  <span>
                    Inactive: <strong>{overview.employees.inactive}</strong>
                  </span>
                </div>
              )}
              {employeesQuery.isPending ? (
                <Skeleton height={110} />
              ) : employeesQuery.data?.data.items.length ? (
                <div className={styles.list}>
                  {employeesQuery.data.data.items.map((emp) => (
                    <div key={emp.id} className={styles.listRow}>
                      <div className={styles.listLeft}>
                        <Avatar name={emp.name} size="sm" />
                        <div className={styles.listText}>
                          <div className={styles.listTitle}>{emp.name}</div>
                          <div className={styles.listMeta}>
                            {emp.employee_code ?? "—"} ·{" "}
                            {emp.designation ?? "Employee"}
                          </div>
                        </div>
                      </div>
                      <Badge
                        label={emp.is_active ? "Active" : "Inactive"}
                        tone={emp.is_active ? "success" : "neutral"}
                        dot
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No employees registered yet" />
              )}
            </Card>
          </section>

          {/* Recent Tasks & Recent Issues */}
          <section className={styles.twoCol}>
            <Card
              title="Recent Tasks"
              headerAction={
                <Button
                  variant="ghost"
                  size="sm"
                  rightIcon={<ArrowRight size={14} />}
                  onClick={() => navigate("/tasks")}
                >
                  Manage
                </Button>
              }
            >
              {tasksQuery.isPending ? (
                <Skeleton height={140} />
              ) : tasksQuery.data?.data.items.length ? (
                <div className={styles.list}>
                  {tasksQuery.data.data.items.map((t) => (
                    <div key={t.id} className={styles.listRow}>
                      <div className={styles.listText}>
                        <div className={styles.listTitle}>{t.title}</div>
                        <div className={styles.listMeta}>
                          {t.assigned_to_name ?? "Unassigned"}
                          {t.due_at ? ` · Due ${t.due_at.slice(0, 10)}` : ""}
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: 6,
                          flexWrap: "wrap",
                          justifyContent: "flex-end",
                        }}
                      >
                        <PriorityBadge priority={t.priority} />
                        {t.status !== "rejected" && (
                          <StatusBadge status={t.status as TaskStatus} />
                        )}
                        {t.is_overdue &&
                          t.status !== "submitted" &&
                          t.status !== "approved" && <DerivedOverdueBadge />}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No tasks created yet" />
              )}
            </Card>

            <Card
              title="Recent Issues"
              headerAction={
                <Button
                  variant="ghost"
                  size="sm"
                  rightIcon={<ArrowRight size={14} />}
                  onClick={() => navigate("/issues")}
                >
                  Triage
                </Button>
              }
            >
              {issuesQuery.isPending ? (
                <Skeleton height={140} />
              ) : issuesQuery.data?.data.items.length ? (
                <div className={styles.list}>
                  {issuesQuery.data.data.items.map((issue) => {
                    const accentClass =
                      issue.status === "reported"
                        ? styles.issueAccentReported
                        : issue.status === "assigned"
                          ? styles.issueAccentAssigned
                          : issue.status === "in_progress"
                            ? styles.issueAccentProgress
                            : styles.issueAccentCompleted;
                    const mappedStatus: IssueStatus =
                      issue.status === "resolved" || issue.status === "closed"
                        ? "completed"
                        : issue.status;
                    return (
                      <div
                        key={issue.id}
                        className={`${styles.issueCard} ${accentClass}`}
                      >
                        <div className={styles.issueTop}>
                          <span>
                            #ISS-{issue.id} ·{" "}
                            <StatusBadge status={mappedStatus} />
                          </span>
                          <span>{issue.created_at.slice(0, 10)}</span>
                        </div>
                        <div className={styles.listTitle}>{issue.title}</div>
                        <div className={styles.listMeta}>
                          Reported by {issue.reported_by_name ?? "Employee"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState title="No issues reported" />
              )}
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
