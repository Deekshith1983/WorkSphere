import { useMemo, useState } from "react";
import { endOfMonth, format, startOfMonth, subDays, subMonths } from "date-fns";
import toast from "react-hot-toast";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileWarning,
  Users,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import {
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../../components/feedback/Feedback";
import { DatePicker, Select } from "../../../components/forms/FormControls";
import { Button } from "../../../components/ui/Button";
import { StatCard } from "../../../components/ui/Card";
import { Tabs, type TabItem } from "../../../components/ui/Tabs";
import { normalizeApiError } from "../../../services/apiError";
import { useDashboardOverview } from "../../dashboard/hooks/useDashboard";
import {
  useAttendanceReport,
  useEmployeesReport,
  useIssuesReport,
  useTasksReport,
} from "../hooks/useReports";
import type {
  BaseReportParams,
  ReportIssueStatus,
  ReportTaskPriority,
  ReportTaskStatus,
} from "../types/report.types";
import { downloadCsv } from "../utils/exportCsv";
import styles from "./ReportsPage.module.css";

type ReportTab = "overview" | "employees" | "tasks" | "attendance" | "issues";
type PresetKey = "today" | "week" | "month" | "prev_month" | "custom";

const REPORT_TABS: TabItem<ReportTab>[] = [
  { key: "overview", label: "Overview" },
  { key: "employees", label: "Employees" },
  { key: "tasks", label: "Tasks & Reviews" },
  { key: "attendance", label: "Attendance" },
  { key: "issues", label: "Issues" },
];

function getPresetDates(preset: Exclude<PresetKey, "custom">): {
  from: string;
  to: string;
} {
  const now = new Date();
  const fmt = (d: Date) => format(d, "yyyy-MM-dd");
  if (preset === "today") {
    return { from: fmt(now), to: fmt(now) };
  }
  if (preset === "week") {
    return { from: fmt(subDays(now, 6)), to: fmt(now) };
  }
  if (preset === "prev_month") {
    const prev = subMonths(now, 1);
    return { from: fmt(startOfMonth(prev)), to: fmt(endOfMonth(prev)) };
  }
  return { from: fmt(startOfMonth(now)), to: fmt(now) };
}

function formatShortDate(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return format(dt, "d MMM");
}

function formatRangeHeading(from: string, to: string): string {
  const f = new Date(`${from}T00:00:00`);
  const t = new Date(`${to}T00:00:00`);
  if (Number.isNaN(f.getTime()) || Number.isNaN(t.getTime())) {
    return `${from} – ${to}`;
  }
  if (from === to) return format(f, "d MMM yyyy");
  return `${format(f, "d MMM")} – ${format(t, "d MMM yyyy")}`;
}

export function ReportsPage() {
  const navigate = useNavigate();
  const initialRange = getPresetDates("month");

  const [activeTab, setActiveTab] = useState<ReportTab>("overview");
  const [preset, setPreset] = useState<PresetKey>("month");
  const [fromDate, setFromDate] = useState(initialRange.from);
  const [toDate, setToDate] = useState(initialRange.to);

  // Scoped backend-supported filters
  const [taskEmployeeId, setTaskEmployeeId] = useState("");
  const [taskPriority, setTaskPriority] = useState<"" | ReportTaskPriority>("");
  const [taskStatus, setTaskStatus] = useState<"" | ReportTaskStatus>("");
  const [attendanceUserId, setAttendanceUserId] = useState("");
  const [issueEmployeeId, setIssueEmployeeId] = useState("");
  const [issueStatus, setIssueStatus] = useState<"" | ReportIssueStatus>("");

  const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);

  const baseParams: BaseReportParams = useMemo(() => {
    if (preset === "prev_month" || preset === "custom") {
      return {
        period: "custom",
        from_date: fromDate,
        to_date: toDate,
      };
    }
    return {
      period: preset,
      from_date: fromDate,
      to_date: toDate,
    };
  }, [preset, fromDate, toDate]);

  const overviewQuery = useDashboardOverview();
  const employeesReportQuery = useEmployeesReport(baseParams, !invalidRange);
  const tasksReportQuery = useTasksReport(
    {
      ...baseParams,
      assigned_to: taskEmployeeId ? Number(taskEmployeeId) : undefined,
      priority: taskPriority || undefined,
      status: taskStatus || undefined,
    },
    !invalidRange,
  );
  const attendanceReportQuery = useAttendanceReport(
    {
      ...baseParams,
      user_id: attendanceUserId ? Number(attendanceUserId) : undefined,
    },
    !invalidRange,
  );
  const issuesReportQuery = useIssuesReport(
    {
      ...baseParams,
      assigned_to: issueEmployeeId ? Number(issueEmployeeId) : undefined,
      status: issueStatus || undefined,
    },
    !invalidRange,
  );

  const employees = useMemo(
    () => employeesReportQuery.data?.data.items ?? [],
    [employeesReportQuery.data],
  );

  const employeeOptions = useMemo(
    () => [
      { value: "", label: "All employees" },
      ...employees.map((e) => ({
        value: String(e.id),
        label: e.employee_code ? `${e.name} (${e.employee_code})` : e.name,
      })),
    ],
    [employees],
  );

  const taskSummary = tasksReportQuery.data?.data.summary;
  const taskByEmployee = useMemo(
    () => tasksReportQuery.data?.data.by_employee ?? [],
    [tasksReportQuery.data],
  );
  const attData = attendanceReportQuery.data?.data;
  const issueSummary = issuesReportQuery.data?.data.summary;
  const empCounts = overviewQuery.data?.data.employees;

  const handlePreset = (next: PresetKey) => {
    setPreset(next);
    if (next !== "custom") {
      const range = getPresetDates(next);
      setFromDate(range.from);
      setToDate(range.to);
    }
  };

  const overallTaskOutcomeData = useMemo(() => {
    if (!taskSummary) return [];
    const total = taskSummary.total;
    const outcomeTotal = taskSummary.approved + taskSummary.overdue;
    const pctBase = outcomeTotal > 0 ? outcomeTotal : total;
    return [
      {
        name: "Approved",
        value: taskSummary.approved,
        fill: "#16865c",
        percent:
          pctBase > 0
            ? Math.round((taskSummary.approved / pctBase) * 1000) / 10
            : 0,
      },
      {
        name: "Overdue",
        value: taskSummary.overdue,
        fill: "#d94f4f",
        percent:
          pctBase > 0
            ? Math.round((taskSummary.overdue / pctBase) * 1000) / 10
            : 0,
      },
    ].filter((d) => d.value > 0);
  }, [taskSummary]);

  const taskStatusPieData = useMemo(() => {
    if (!taskSummary) return [];
    return [
      { name: "Assigned", value: taskSummary.assigned, fill: "#315b91" },
      { name: "Accepted", value: taskSummary.accepted, fill: "#6366f1" },
      { name: "In Progress", value: taskSummary.in_progress, fill: "#d99024" },
      { name: "Submitted", value: taskSummary.submitted, fill: "#18a999" },
      { name: "Approved", value: taskSummary.approved, fill: "#16865c" },
    ].filter((d) => d.value > 0);
  }, [taskSummary]);

  const taskPriorityBarData = useMemo(() => {
    if (!taskSummary) return [];
    return [
      { name: "High", count: taskSummary.by_priority.High, fill: "#d94f4f" },
      {
        name: "Medium",
        count: taskSummary.by_priority.Medium,
        fill: "#d99024",
      },
      { name: "Low", count: taskSummary.by_priority.Low, fill: "#0f766e" },
    ];
  }, [taskSummary]);

  const issueStatusPieData = useMemo(() => {
    if (!issueSummary) return [];
    return [
      { name: "Reported", value: issueSummary.reported, fill: "#d94f4f" },
      { name: "Assigned", value: issueSummary.assigned, fill: "#315b91" },
      { name: "In Progress", value: issueSummary.in_progress, fill: "#d99024" },
      {
        name: "Completed",
        value:
          issueSummary.completed + issueSummary.resolved + issueSummary.closed,
        fill: "#16865c",
      },
    ].filter((d) => d.value > 0);
  }, [issueSummary]);

  const attendanceTrendData = useMemo(() => {
    const daily = [...(attData?.daily ?? [])].reverse();
    return daily.map((d) => ({
      date: formatShortDate(d.date),
      rawDate: d.date,
      Present: d.present,
      Incomplete: d.incomplete,
      Hours: d.total_working_hours,
    }));
  }, [attData]);

  const employeeWorkloadData = useMemo(
    () =>
      employees
        .filter((e) => e.total_tasks > 0)
        .slice(0, 10)
        .map((e) => ({
          name: e.name.split(" ")[0],
          Approved: e.approved_tasks,
          Submitted: e.submitted_tasks,
          InProgress: e.in_progress_tasks,
          Overdue: e.overdue_tasks,
        })),
    [employees],
  );

  const rejectionTotals = useMemo(() => {
    const totalRequests = employees.reduce(
      (sum, e) => sum + e.rejection_requests,
      0,
    );
    const approved = employees.reduce(
      (sum, e) => sum + e.approved_rejections,
      0,
    );
    const other = Math.max(0, totalRequests - approved);
    return { totalRequests, approved, other };
  }, [employees]);

  const attendanceCompletionRate = useMemo(() => {
    const recorded = attData?.summary.recorded_days ?? 0;
    const present = attData?.summary.present_days ?? 0;
    if (recorded === 0) return 0;
    return Math.round((present / recorded) * 1000) / 10;
  }, [attData]);

  const handleExportCsv = () => {
    const suffix = `${fromDate}_to_${toDate}`;
    if (activeTab === "employees" || activeTab === "overview") {
      if (employees.length === 0) {
        toast.error("No employee report rows to export.");
        return;
      }
      downloadCsv(
        `worksphere-employees-report-${suffix}.csv`,
        [
          "Employee Code",
          "Name",
          "Designation",
          "Status",
          "Total Tasks",
          "Pending Tasks",
          "In Progress",
          "Submitted",
          "Approved",
          "Overdue",
          "Rejection Requests",
          "Approved Rejections",
          "Present Days",
          "Incomplete Days",
          "Working Hours",
          "Assigned Issues",
          "Completed Issues",
        ],
        employees.map((e) => [
          e.employee_code ?? "",
          e.name,
          e.designation ?? "",
          e.is_active === 1 ? "Active" : "Inactive",
          e.total_tasks,
          e.pending_tasks,
          e.in_progress_tasks,
          e.submitted_tasks,
          e.approved_tasks,
          e.overdue_tasks,
          e.rejection_requests,
          e.approved_rejections,
          e.present_days,
          e.incomplete_days,
          e.total_working_hours,
          e.assigned_issues,
          e.completed_issues,
        ]),
      );
      toast.success("Exported employee performance CSV.");
      return;
    }

    if (activeTab === "tasks") {
      if (taskByEmployee.length === 0) {
        toast.error("No task report rows to export.");
        return;
      }
      downloadCsv(
        `worksphere-tasks-report-${suffix}.csv`,
        [
          "Employee Code",
          "Employee Name",
          "Total Tasks",
          "Submitted Tasks",
          "Approved Tasks",
          "Overdue Tasks",
        ],
        taskByEmployee.map((e) => [
          e.employee_code ?? "",
          e.name,
          e.total_tasks,
          e.submitted_tasks,
          e.approved_tasks,
          e.overdue_tasks,
        ]),
      );
      toast.success("Exported task report CSV.");
      return;
    }

    if (activeTab === "attendance") {
      const rows = attData?.by_employee ?? [];
      if (rows.length === 0) {
        toast.error("No attendance report rows to export.");
        return;
      }
      downloadCsv(
        `worksphere-attendance-report-${suffix}.csv`,
        [
          "Employee Code",
          "Employee Name",
          "Recorded Days",
          "Present Days",
          "Incomplete Days",
          "Working Hours",
        ],
        rows.map((e) => [
          e.employee_code ?? "",
          e.name,
          e.recorded_days,
          e.present_days,
          e.incomplete_days,
          e.total_working_hours,
        ]),
      );
      toast.success("Exported attendance report CSV.");
      return;
    }

    if (!issueSummary) {
      toast.error("No issue report summary to export.");
      return;
    }
    downloadCsv(
      `worksphere-issues-report-${suffix}.csv`,
      [
        "From Date",
        "To Date",
        "Total Issues",
        "Reported",
        "Assigned",
        "In Progress",
        "Completed",
        "Resolved",
        "Closed",
        "Overdue",
        "Completion Rate (%)",
      ],
      [
        [
          fromDate,
          toDate,
          issueSummary.total,
          issueSummary.reported,
          issueSummary.assigned,
          issueSummary.in_progress,
          issueSummary.completed,
          issueSummary.resolved,
          issueSummary.closed,
          issueSummary.overdue,
          issueSummary.completion_rate_percent,
        ],
      ],
    );
    toast.success("Exported issue summary CSV.");
  };

  const anyError =
    employeesReportQuery.error ??
    tasksReportQuery.error ??
    attendanceReportQuery.error ??
    issuesReportQuery.error;

  const isLoadingCore =
    employeesReportQuery.isLoading ||
    tasksReportQuery.isLoading ||
    attendanceReportQuery.isLoading ||
    issuesReportQuery.isLoading;

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <div className={styles.headerLeft}>
          <span className={styles.headerMeta}>
            {formatRangeHeading(fromDate, toDate)} · All employees
          </span>
          <h1 className={styles.headerTitle}>Reports</h1>
        </div>

        <div className={styles.controlsBar}>
          <div
            className={styles.presetGroup}
            role="group"
            aria-label="Date range presets"
          >
            {(
              [
                { key: "today", label: "Today" },
                { key: "week", label: "7 days" },
                { key: "month", label: "This month" },
                { key: "prev_month", label: "Prev month" },
                { key: "custom", label: "Custom" },
              ] as const
            ).map((p) => (
              <button
                key={p.key}
                type="button"
                className={[
                  styles.presetBtn,
                  preset === p.key ? styles.presetBtnActive : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => handlePreset(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>

          {preset === "custom" && (
            <div className={styles.dateRange}>
              <div className={styles.dateInput}>
                <DatePicker
                  value={fromDate}
                  onChange={(e) => {
                    setPreset("custom");
                    setFromDate(e.target.value);
                  }}
                  aria-label="Start date"
                />
              </div>
              <span className={styles.dateSep}>to</span>
              <div className={styles.dateInput}>
                <DatePicker
                  value={toDate}
                  onChange={(e) => {
                    setPreset("custom");
                    setToDate(e.target.value);
                  }}
                  aria-label="End date"
                />
              </div>
            </div>
          )}

          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download size={14} />}
            onClick={handleExportCsv}
            disabled={invalidRange || isLoadingCore}
          >
            Export CSV
          </Button>
        </div>
      </div>

      <Tabs
        items={REPORT_TABS}
        activeKey={activeTab}
        onChange={setActiveTab}
        ariaLabel="Report categories"
      />

      {invalidRange ? (
        <ErrorState
          title="Invalid date range"
          message="Start date cannot be later than end date."
        />
      ) : anyError ? (
        <ErrorState
          title="Failed to load reports"
          message={normalizeApiError(anyError).message}
          onRetry={() => {
            void employeesReportQuery.refetch();
            void tasksReportQuery.refetch();
            void attendanceReportQuery.refetch();
            void issuesReportQuery.refetch();
          }}
        />
      ) : isLoadingCore ? (
        <div className={styles.kpiGrid3}>
          <Skeleton height={104} />
          <Skeleton height={104} />
          <Skeleton height={104} />
        </div>
      ) : (
        <>
          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === "overview" && (
            <>
              <div className={styles.kpiGrid3}>
                <div className={styles.heroKpi}>
                  <span className={styles.heroKpiLabel}>
                    Task approval rate
                  </span>
                  <div className={styles.heroKpiBottom}>
                    <span className={styles.heroKpiValue}>
                      {taskSummary?.approval_rate_percent ?? 0}%
                    </span>
                    <span className={styles.heroKpiMeta}>
                      {taskSummary?.approved ?? 0} / {taskSummary?.total ?? 0}{" "}
                      approved
                    </span>
                  </div>
                </div>

                <div className={styles.heroKpi}>
                  <span className={styles.heroKpiLabel}>
                    Attendance completion
                  </span>
                  <div className={styles.heroKpiBottom}>
                    <span
                      className={`${styles.heroKpiValue} ${styles.heroKpiValueTeal}`}
                    >
                      {attendanceCompletionRate}%
                    </span>
                    <span
                      className={`${styles.heroKpiMeta} ${styles.heroKpiMetaMuted}`}
                    >
                      {attData?.summary.present_days ?? 0} present of{" "}
                      {attData?.summary.recorded_days ?? 0} records
                    </span>
                  </div>
                </div>

                <div className={styles.heroKpi}>
                  <span className={styles.heroKpiLabel}>Issues resolved</span>
                  <div className={styles.heroKpiBottom}>
                    <span className={styles.heroKpiValue}>
                      {(issueSummary?.completed ?? 0) +
                        (issueSummary?.resolved ?? 0) +
                        (issueSummary?.closed ?? 0)}{" "}
                      / {issueSummary?.total ?? 0}
                    </span>
                    <span className={styles.heroKpiMeta}>
                      {issueSummary?.completion_rate_percent ?? 0}% complete
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.chartsGrid2}>
                <section className={styles.chartCard}>
                  <div className={styles.chartHeader}>
                    <div>
                      <h2 className={styles.chartTitle}>
                        Overall task status distribution
                      </h2>
                      <p className={styles.chartSub}>
                        Approved vs. overdue tasks for the selected period
                      </p>
                    </div>
                    <div className={styles.legendRow}>
                      <span className={styles.legendItem}>
                        <span
                          className={styles.legendSwatch}
                          style={{ backgroundColor: "#16865c" }}
                        />
                        Approved
                      </span>
                      <span className={styles.legendItem}>
                        <span
                          className={styles.legendSwatch}
                          style={{ backgroundColor: "#d94f4f" }}
                        />
                        Overdue
                      </span>
                    </div>
                  </div>
                  {!taskSummary ||
                  (taskSummary.total === 0 &&
                    overallTaskOutcomeData.length === 0) ? (
                    <EmptyState
                      icon={<ClipboardList size={22} />}
                      title="No task data"
                      description="No tasks fall within the selected date range."
                    />
                  ) : (
                    <>
                      <div className={styles.donutWrap}>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={overallTaskOutcomeData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={68}
                              outerRadius={96}
                              paddingAngle={
                                overallTaskOutcomeData.length > 1 ? 3 : 0
                              }
                              stroke="none"
                            />
                            <Tooltip
                              formatter={(value, name, item) => {
                                const count = Number(value ?? 0);
                                const pct = (
                                  item?.payload as { percent?: number }
                                )?.percent;
                                return [
                                  pct !== undefined
                                    ? `${count} (${pct}%)`
                                    : `${count}`,
                                  String(name ?? ""),
                                ];
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className={styles.donutCenter}>
                          <span className={styles.donutCenterValue}>
                            {taskSummary.total}
                          </span>
                          <span className={styles.donutCenterLabel}>
                            Total tasks
                          </span>
                        </div>
                      </div>

                      <div className={styles.donutSummaryGrid}>
                        <div className={styles.donutMetric}>
                          <span className={styles.donutMetricLabel}>
                            Total Tasks
                          </span>
                          <span className={styles.donutMetricValue}>
                            {taskSummary.total}
                          </span>
                        </div>
                        <div className={styles.donutMetric}>
                          <span className={styles.donutMetricLabel}>
                            Approved Tasks
                          </span>
                          <span
                            className={styles.donutMetricValue}
                            style={{ color: "#16865c" }}
                          >
                            {taskSummary.approved}
                          </span>
                        </div>
                        <div className={styles.donutMetric}>
                          <span className={styles.donutMetricLabel}>
                            Overdue Tasks
                          </span>
                          <span
                            className={styles.donutMetricValue}
                            style={{ color: "#d94f4f" }}
                          >
                            {taskSummary.overdue}
                          </span>
                        </div>
                        <div className={styles.donutMetric}>
                          <span className={styles.donutMetricLabel}>
                            Approval Rate
                          </span>
                          <span
                            className={styles.donutMetricValue}
                            style={{ color: "#0f766e" }}
                          >
                            {taskSummary.approval_rate_percent}%
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </section>

                <section className={styles.chartCard}>
                  <div className={styles.chartHeader}>
                    <div>
                      <h2 className={styles.chartTitle}>Issues by status</h2>
                      <p className={styles.chartSub}>
                        Original issue records (no double-counting)
                      </p>
                    </div>
                    <Link to="/issues" className={styles.linkBtn}>
                      View issues
                    </Link>
                  </div>

                  {!issueSummary || issueSummary.total === 0 ? (
                    <EmptyState
                      icon={<FileWarning size={22} />}
                      title="No issues recorded"
                      description="No issues were created in the selected range."
                    />
                  ) : (
                    <div className={styles.progressList}>
                      {[
                        {
                          label: "Reported (Awaiting assignment)",
                          count: issueSummary.reported,
                          color: "#d94f4f",
                        },
                        {
                          label: "Assigned",
                          count: issueSummary.assigned,
                          color: "#10203a",
                        },
                        {
                          label: "In Progress",
                          count: issueSummary.in_progress,
                          color: "#d99024",
                        },
                        {
                          label: "Completed / Resolved",
                          count:
                            issueSummary.completed +
                            issueSummary.resolved +
                            issueSummary.closed,
                          color: "#0f766e",
                        },
                      ].map((row) => {
                        const pct =
                          issueSummary.total > 0
                            ? Math.round((row.count / issueSummary.total) * 100)
                            : 0;
                        return (
                          <div key={row.label} className={styles.progressRow}>
                            <div className={styles.progressTop}>
                              <span className={styles.progressLabel}>
                                {row.label}
                              </span>
                              <span className={styles.progressMeta}>
                                {row.count} ({pct}%)
                              </span>
                            </div>
                            <div className={styles.progressTrack}>
                              <div
                                className={styles.progressFill}
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: row.color,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              <section className={styles.chartCard}>
                <div className={styles.chartHeader}>
                  <div>
                    <h2 className={styles.chartTitle}>
                      Attendance daily trend
                    </h2>
                    <p className={styles.chartSub}>
                      Daily present and incomplete attendance across the
                      selected period
                    </p>
                  </div>
                </div>
                {attendanceTrendData.length === 0 ? (
                  <EmptyState
                    icon={<CalendarCheck size={22} />}
                    title="No attendance trend"
                    description="No attendance records exist for the selected period."
                  />
                ) : (
                  <div className={styles.chartBox}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={attendanceTrendData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e3e8ef"
                        />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="Present"
                          stroke="#0f766e"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="Incomplete"
                          stroke="#d99024"
                          strokeWidth={2}
                          dot={{ r: 3 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>
            </>
          )}

          {/* ================= EMPLOYEES TAB ================= */}
          {activeTab === "employees" && (
            <>
              <div className={styles.kpiGrid4}>
                <StatCard
                  label="Total Employees"
                  value={empCounts?.total ?? employees.length}
                  description="Registered employee accounts"
                  icon={<Users size={18} />}
                  tone="primary"
                />
                <StatCard
                  label="Active"
                  value={
                    empCounts?.active ??
                    employees.filter((e) => e.is_active === 1).length
                  }
                  description="Eligible for tasks & attendance"
                  icon={<CheckCircle2 size={18} />}
                  tone="success"
                />
                <StatCard
                  label="Inactive"
                  value={
                    empCounts?.inactive ??
                    employees.filter((e) => e.is_active === 0).length
                  }
                  description="Deactivated accounts"
                  icon={<AlertTriangle size={18} />}
                  tone="warning"
                />
                <StatCard
                  label="Total Working Hours"
                  value={
                    Math.round(
                      employees.reduce((s, e) => s + e.total_working_hours, 0) *
                        10,
                    ) / 10
                  }
                  description="Completed shifts in period"
                  icon={<Clock size={18} />}
                  tone="accent"
                />
              </div>

              <section className={styles.chartCard}>
                <div className={styles.chartHeader}>
                  <div>
                    <h2 className={styles.chartTitle}>
                      Employee task workload
                    </h2>
                    <p className={styles.chartSub}>
                      Approved, submitted, in-progress, and overdue tasks per
                      employee
                    </p>
                  </div>
                </div>
                {employeeWorkloadData.length === 0 ? (
                  <EmptyState
                    icon={<Users size={22} />}
                    title="No workload data"
                    description="No employees have assigned tasks in this date range."
                  />
                ) : (
                  <div className={styles.chartBox}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={employeeWorkloadData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e3e8ef"
                        />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="Approved" stackId="a" fill="#16865c" />
                        <Bar dataKey="Submitted" stackId="a" fill="#18a999" />
                        <Bar
                          dataKey="InProgress"
                          name="In Progress"
                          stackId="a"
                          fill="#d99024"
                        />
                        <Bar dataKey="Overdue" fill="#d94f4f" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>

              <section className={styles.tableCard}>
                <div className={styles.tableHeader}>
                  <div>
                    <h2 className={styles.chartTitle}>
                      Employee performance summary
                    </h2>
                    <p className={styles.chartSub}>
                      Click any employee row to open their profile
                    </p>
                  </div>
                </div>
                {employees.length === 0 ? (
                  <div style={{ padding: "24px" }}>
                    <EmptyState
                      icon={<Users size={22} />}
                      title="No employees found"
                      description="Add employees to view performance metrics."
                    />
                  </div>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Designation</th>
                          <th>Tasks</th>
                          <th>Approved</th>
                          <th>Pending</th>
                          <th>Overdue</th>
                          <th>Present</th>
                          <th>Hours</th>
                          <th>Issues</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employees.map((emp) => (
                          <tr
                            key={emp.id}
                            className={styles.tableRowClickable}
                            onClick={() => navigate(`/employees/${emp.id}`)}
                          >
                            <td>
                              <div className={styles.empName}>{emp.name}</div>
                              <div className={styles.empCode}>
                                {emp.employee_code ?? `#${emp.id}`}
                              </div>
                            </td>
                            <td>{emp.designation ?? "—"}</td>
                            <td>{emp.total_tasks}</td>
                            <td>{emp.approved_tasks}</td>
                            <td>{emp.pending_tasks}</td>
                            <td
                              style={{
                                color:
                                  emp.overdue_tasks > 0 ? "#d94f4f" : undefined,
                                fontWeight: emp.overdue_tasks > 0 ? 700 : 400,
                              }}
                            >
                              {emp.overdue_tasks}
                            </td>
                            <td>{emp.present_days}</td>
                            <td>{emp.total_working_hours}h</td>
                            <td>
                              {emp.completed_issues} / {emp.assigned_issues}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* ================= TASKS & REVIEWS TAB ================= */}
          {activeTab === "tasks" && (
            <>
              <div className={styles.filterRow}>
                <div className={styles.filterItem}>
                  <Select
                    aria-label="Filter tasks by employee"
                    value={taskEmployeeId}
                    onChange={(e) => setTaskEmployeeId(e.target.value)}
                    options={employeeOptions}
                  />
                </div>
                <div className={styles.filterItem}>
                  <Select
                    aria-label="Filter tasks by priority"
                    value={taskPriority}
                    onChange={(e) =>
                      setTaskPriority(e.target.value as "" | ReportTaskPriority)
                    }
                    options={[
                      { value: "", label: "All priorities" },
                      { value: "High", label: "High" },
                      { value: "Medium", label: "Medium" },
                      { value: "Low", label: "Low" },
                    ]}
                  />
                </div>
                <div className={styles.filterItem}>
                  <Select
                    aria-label="Filter tasks by status"
                    value={taskStatus}
                    onChange={(e) =>
                      setTaskStatus(e.target.value as "" | ReportTaskStatus)
                    }
                    options={[
                      { value: "", label: "All statuses" },
                      { value: "assigned", label: "Assigned" },
                      { value: "accepted", label: "Accepted" },
                      { value: "in_progress", label: "In Progress" },
                      { value: "submitted", label: "Submitted" },
                      { value: "approved", label: "Approved" },
                    ]}
                  />
                </div>
              </div>

              <div className={styles.kpiGrid4}>
                <StatCard
                  label="Total Tasks"
                  value={taskSummary?.total ?? 0}
                  description="Created / started in range"
                  icon={<ClipboardList size={18} />}
                  tone="primary"
                />
                <StatCard
                  label="Awaiting Review"
                  value={taskSummary?.submitted ?? 0}
                  description="Submitted (never marked overdue)"
                  icon={<Clock size={18} />}
                  tone="accent"
                />
                <StatCard
                  label="Approved"
                  value={taskSummary?.approved ?? 0}
                  description={`${taskSummary?.approval_rate_percent ?? 0}% approval rate`}
                  icon={<CheckCircle2 size={18} />}
                  tone="success"
                />
                <StatCard
                  label="Overdue"
                  value={taskSummary?.overdue ?? 0}
                  description="Unsubmitted & past deadline"
                  icon={<AlertTriangle size={18} />}
                  tone="error"
                />
              </div>

              <div className={styles.chartsGridEqual}>
                <section className={styles.chartCard}>
                  <div className={styles.chartHeader}>
                    <div>
                      <h2 className={styles.chartTitle}>
                        Task status distribution
                      </h2>
                      <p className={styles.chartSub}>
                        Submitted and Approved tracked separately
                      </p>
                    </div>
                  </div>
                  {taskStatusPieData.length === 0 ? (
                    <EmptyState
                      icon={<ClipboardList size={22} />}
                      title="No tasks to chart"
                      description="Adjust filters or choose a wider date range."
                    />
                  ) : (
                    <div className={styles.chartBox}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={taskStatusPieData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={58}
                            outerRadius={92}
                            paddingAngle={3}
                          />
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </section>

                <section className={styles.chartCard}>
                  <div className={styles.chartHeader}>
                    <div>
                      <h2 className={styles.chartTitle}>Tasks by priority</h2>
                      <p className={styles.chartSub}>
                        High, Medium, and Low priority breakdown
                      </p>
                    </div>
                  </div>
                  {!taskSummary || taskSummary.total === 0 ? (
                    <EmptyState
                      icon={<ClipboardList size={22} />}
                      title="No priority data"
                      description="No tasks match the current filters."
                    />
                  ) : (
                    <div className={styles.chartBox}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={taskPriorityBarData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#e3e8ef"
                          />
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fontSize: 12 }}
                          />
                          <Tooltip />
                          <Bar
                            dataKey="count"
                            name="Tasks"
                            radius={[6, 6, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </section>
              </div>

              <div className={styles.policyBanner}>
                <strong>Rejection Policy:</strong> Only Medium- and Low-priority
                tasks can be rejected. Each employee may have at most{" "}
                <strong>1 Admin-approved rejection per calendar month</strong>.
                Pending or denied requests do not release the employee or count
                toward the limit. In this range:{" "}
                <strong>{rejectionTotals.totalRequests}</strong> rejection
                request(s), <strong>{rejectionTotals.approved}</strong>{" "}
                Admin-approved.
              </div>

              <section className={styles.tableCard}>
                <div className={styles.tableHeader}>
                  <div>
                    <h2 className={styles.chartTitle}>
                      Employee-wise task & rejection breakdown
                    </h2>
                    <p className={styles.chartSub}>
                      Click an employee to inspect details or jump to Task
                      Reviews
                    </p>
                  </div>
                  <Link to="/task-reviews" className={styles.linkBtn}>
                    Open Task Reviews
                  </Link>
                </div>
                {taskByEmployee.length === 0 ? (
                  <div style={{ padding: "24px" }}>
                    <EmptyState
                      icon={<ClipboardList size={22} />}
                      title="No employee task records"
                      description="No tasks match the selected filters."
                    />
                  </div>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Total Tasks</th>
                          <th>Submitted</th>
                          <th>Approved</th>
                          <th>Overdue</th>
                          <th>Rejection Requests</th>
                          <th>Approved Rejections</th>
                        </tr>
                      </thead>
                      <tbody>
                        {taskByEmployee.map((row) => {
                          const perf = employees.find((e) => e.id === row.id);
                          return (
                            <tr
                              key={row.id}
                              className={styles.tableRowClickable}
                              onClick={() => navigate(`/employees/${row.id}`)}
                            >
                              <td>
                                <div className={styles.empName}>{row.name}</div>
                                <div className={styles.empCode}>
                                  {row.employee_code ?? `#${row.id}`}
                                </div>
                              </td>
                              <td>{row.total_tasks}</td>
                              <td>{row.submitted_tasks}</td>
                              <td>{row.approved_tasks}</td>
                              <td
                                style={{
                                  color:
                                    row.overdue_tasks > 0
                                      ? "#d94f4f"
                                      : undefined,
                                  fontWeight: row.overdue_tasks > 0 ? 700 : 400,
                                }}
                              >
                                {row.overdue_tasks}
                              </td>
                              <td>{perf?.rejection_requests ?? 0}</td>
                              <td>{perf?.approved_rejections ?? 0}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* ================= ATTENDANCE TAB ================= */}
          {activeTab === "attendance" && (
            <>
              <div className={styles.filterRow}>
                <div className={styles.filterItem}>
                  <Select
                    aria-label="Filter attendance by employee"
                    value={attendanceUserId}
                    onChange={(e) => setAttendanceUserId(e.target.value)}
                    options={employeeOptions}
                  />
                </div>
                <Link to="/attendance" className={styles.linkBtn}>
                  Open daily Attendance log
                </Link>
              </div>

              <div className={styles.kpiGrid3}>
                <StatCard
                  label="Present (Today)"
                  value={attData?.today_status_breakdown.present ?? 0}
                  description="Checked in today"
                  icon={<CheckCircle2 size={18} />}
                  tone="success"
                />
                <StatCard
                  label="Incomplete (Today)"
                  value={attData?.today_status_breakdown.incomplete ?? 0}
                  description="Missing check-out"
                  icon={<Clock size={18} />}
                  tone="warning"
                />
                <StatCard
                  label="Absent (Today)"
                  value={attData?.today_status_breakdown.absent ?? 0}
                  description="Active task, no check-in"
                  icon={<AlertTriangle size={18} />}
                  tone="error"
                />
              </div>

              <section className={styles.chartCard}>
                <div className={styles.chartHeader}>
                  <div>
                    <h2 className={styles.chartTitle}>
                      Daily attendance summary
                    </h2>
                    <p className={styles.chartSub}>
                      {attData?.summary.recorded_days ?? 0} records ·{" "}
                      {attData?.summary.total_working_hours ?? 0} total hours
                    </p>
                  </div>
                </div>
                {attendanceTrendData.length === 0 ? (
                  <EmptyState
                    icon={<CalendarCheck size={22} />}
                    title="No attendance records"
                    description="No check-ins were logged in the selected date range."
                  />
                ) : (
                  <div className={styles.chartBox}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={attendanceTrendData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e3e8ef"
                        />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Legend />
                        <Bar
                          dataKey="Present"
                          fill="#16865c"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="Incomplete"
                          fill="#d99024"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>

              <section className={styles.tableCard}>
                <div className={styles.tableHeader}>
                  <div>
                    <h2 className={styles.chartTitle}>
                      Employee-wise attendance history
                    </h2>
                    <p className={styles.chartSub}>
                      Completed and incomplete shifts for the selected period
                    </p>
                  </div>
                </div>
                {(attData?.by_employee ?? []).length === 0 ? (
                  <div style={{ padding: "24px" }}>
                    <EmptyState
                      icon={<CalendarCheck size={22} />}
                      title="No employee attendance data"
                      description="Try changing the date range or employee filter."
                    />
                  </div>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Recorded Days</th>
                          <th>Present Days</th>
                          <th>Incomplete Days</th>
                          <th>Working Hours</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(attData?.by_employee ?? []).map((row) => (
                          <tr
                            key={row.user_id}
                            className={styles.tableRowClickable}
                            onClick={() =>
                              navigate(`/employees/${row.user_id}`)
                            }
                          >
                            <td>
                              <div className={styles.empName}>{row.name}</div>
                              <div className={styles.empCode}>
                                {row.employee_code ?? `#${row.user_id}`}
                              </div>
                            </td>
                            <td>{row.recorded_days}</td>
                            <td>{row.present_days}</td>
                            <td>{row.incomplete_days}</td>
                            <td>{row.total_working_hours}h</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* ================= ISSUES TAB ================= */}
          {activeTab === "issues" && (
            <>
              <div className={styles.filterRow}>
                <div className={styles.filterItem}>
                  <Select
                    aria-label="Filter issues by assigned employee"
                    value={issueEmployeeId}
                    onChange={(e) => setIssueEmployeeId(e.target.value)}
                    options={employeeOptions}
                  />
                </div>
                <div className={styles.filterItem}>
                  <Select
                    aria-label="Filter issues by status"
                    value={issueStatus}
                    onChange={(e) =>
                      setIssueStatus(e.target.value as "" | ReportIssueStatus)
                    }
                    options={[
                      { value: "", label: "All statuses" },
                      { value: "reported", label: "Reported" },
                      { value: "assigned", label: "Assigned" },
                      { value: "in_progress", label: "In Progress" },
                      { value: "completed", label: "Completed" },
                    ]}
                  />
                </div>
                <Link to="/issues" className={styles.linkBtn}>
                  Manage issues
                </Link>
              </div>

              <div className={styles.kpiGrid4}>
                <StatCard
                  label="Total Issues"
                  value={issueSummary?.total ?? 0}
                  description="Original reported issues"
                  icon={<FileWarning size={18} />}
                  tone="primary"
                />
                <StatCard
                  label="Awaiting Assignment"
                  value={issueSummary?.reported ?? 0}
                  description="Reported status"
                  icon={<AlertTriangle size={18} />}
                  tone="warning"
                />
                <StatCard
                  label="In Progress"
                  value={issueSummary?.in_progress ?? 0}
                  description="Actively being resolved"
                  icon={<Clock size={18} />}
                  tone="accent"
                />
                <StatCard
                  label="Completed"
                  value={
                    (issueSummary?.completed ?? 0) +
                    (issueSummary?.resolved ?? 0) +
                    (issueSummary?.closed ?? 0)
                  }
                  description={`${issueSummary?.completion_rate_percent ?? 0}% resolution rate`}
                  icon={<CheckCircle2 size={18} />}
                  tone="success"
                />
              </div>

              <div className={styles.chartsGridEqual}>
                <section className={styles.chartCard}>
                  <div className={styles.chartHeader}>
                    <div>
                      <h2 className={styles.chartTitle}>
                        Issue status distribution
                      </h2>
                      <p className={styles.chartSub}>
                        Converted issues are counted once as original issues
                      </p>
                    </div>
                  </div>
                  {issueStatusPieData.length === 0 ? (
                    <EmptyState
                      icon={<FileWarning size={22} />}
                      title="No issues to display"
                      description="No issues match the selected filters."
                    />
                  ) : (
                    <div className={styles.chartBox}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={issueStatusPieData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={58}
                            outerRadius={92}
                            paddingAngle={3}
                          />
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </section>

                <section className={styles.chartCard}>
                  <div className={styles.chartHeader}>
                    <div>
                      <h2 className={styles.chartTitle}>
                        Employee-wise assigned issues
                      </h2>
                      <p className={styles.chartSub}>
                        Completed vs total issues assigned in period
                      </p>
                    </div>
                  </div>
                  {employees.filter((e) => e.assigned_issues > 0).length ===
                  0 ? (
                    <EmptyState
                      icon={<FileWarning size={22} />}
                      title="No assigned issues"
                      description="No employees were assigned issues in this range."
                    />
                  ) : (
                    <div className={styles.progressList}>
                      {employees
                        .filter((e) => e.assigned_issues > 0)
                        .map((e) => {
                          const pct =
                            e.assigned_issues > 0
                              ? Math.round(
                                  (e.completed_issues / e.assigned_issues) *
                                    100,
                                )
                              : 0;
                          return (
                            <div key={e.id} className={styles.progressRow}>
                              <div className={styles.progressTop}>
                                <Link
                                  to={`/employees/${e.id}`}
                                  className={styles.progressLabel}
                                >
                                  {e.name}
                                </Link>
                                <span className={styles.progressMeta}>
                                  {e.completed_issues} / {e.assigned_issues}{" "}
                                  completed
                                </span>
                              </div>
                              <div className={styles.progressTrack}>
                                <div
                                  className={styles.progressFill}
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor: "#0f766e",
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
