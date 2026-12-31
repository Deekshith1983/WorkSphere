import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  AlertCircle,
  CalendarCheck2,
  Clock,
  Eye,
  MapPin,
  RefreshCw,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { EmptyState, Skeleton } from "../../../components/feedback/Feedback";
import { Modal } from "../../../components/feedback/Modal";
import { DatePicker, Select } from "../../../components/forms/FormControls";
import { PageHeader } from "../../../components/navigation/PageHeader";
import {
  DataTable,
  type TableColumn,
} from "../../../components/table/DataTable";
import { Avatar } from "../../../components/ui/Avatar";
import {
  Badge,
  StatusBadge,
  type AttendanceStatus,
} from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card, StatCard } from "../../../components/ui/Card";
import { isApiError } from "../../../services/apiError";
import { useEmployeesList } from "../../employees/hooks/useEmployees";
import {
  useAttendanceList,
  useAttendanceReport,
  useTodayAttendanceSummary,
} from "../hooks/useAttendance";
import type {
  AttendanceRecord,
  AttendanceStatusLabel,
} from "../types/attendance.types";
import styles from "./AttendancePage.module.css";

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysStr(baseDateStr: string, delta: number): string {
  const [y, m, d] = baseDateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function AttendanceMapPreview({ record }: { record: AttendanceRecord }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const hasIn =
    record.check_in_latitude != null && record.check_in_longitude != null;
  const hasOut =
    record.check_out_latitude != null && record.check_out_longitude != null;

  useEffect(() => {
    if (!ref.current || (!hasIn && !hasOut)) return;
    const centerLat = hasIn
      ? record.check_in_latitude!
      : record.check_out_latitude!;
    const centerLng = hasIn
      ? record.check_in_longitude!
      : record.check_out_longitude!;

    const map = L.map(ref.current, { center: [centerLat, centerLng], zoom: 15 });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);

    const bounds: L.LatLngExpression[] = [];
    if (hasIn) {
      const pt: L.LatLngExpression = [
        record.check_in_latitude!,
        record.check_in_longitude!,
      ];
      bounds.push(pt);
      L.circleMarker(pt, {
        radius: 8,
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#16865C",
        fillOpacity: 1,
      })
        .bindPopup("Check-in Location")
        .addTo(map);
    }
    if (hasOut) {
      const pt: L.LatLngExpression = [
        record.check_out_latitude!,
        record.check_out_longitude!,
      ];
      bounds.push(pt);
      L.circleMarker(pt, {
        radius: 8,
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#315B91",
        fillOpacity: 1,
      })
        .bindPopup("Check-out Location")
        .addTo(map);
    }
    if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [32, 32] });
    }
    const timer = window.setTimeout(() => map.invalidateSize(), 120);
    return () => {
      window.clearTimeout(timer);
      map.remove();
    };
  }, [record, hasIn, hasOut]);

  if (!hasIn && !hasOut) {
    return (
      <p style={{ fontSize: "var(--text-sm)", color: "var(--color-text-secondary)" }}>
        No GPS coordinates recorded for this entry.
      </p>
    );
  }

  return <div ref={ref} className={styles.mapBox} />;
}

export function AttendancePage() {
  const [dateFilter, setDateFilter] = useState(todayStr());
  const [statusFilter, setStatusFilter] = useState<"" | AttendanceStatusLabel>("");
  const [employeeId, setEmployeeId] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AttendanceRecord | null>(null);

  const summaryQuery = useTodayAttendanceSummary();
  const employeesQuery = useEmployeesList({ limit: 100, sort_by: "name" });
  const listQuery = useAttendanceList({
    date: dateFilter || undefined,
    status: statusFilter || undefined,
    user_id: employeeId ? Number(employeeId) : undefined,
    page,
    limit: 15,
  });
  const today = todayStr();
  const trendFrom = addDaysStr(today, -7);
  const trendTo = addDaysStr(today, -1);

  const reportQuery = useAttendanceReport({
    period: "custom",
    from_date: trendFrom,
    to_date: trendTo,
    user_id: employeeId ? Number(employeeId) : undefined,
  });

  const summary = summaryQuery.data?.data;
  const items = listQuery.data?.data.items ?? [];
  const pagination = listQuery.data?.data.pagination;

  const expectedPerDay = employeeId
    ? 1
    : (summary?.total_active_employees ?? 0);

  const dailyMap = new Map(
    (reportQuery.data?.data.daily ?? []).map((d) => [d.date, d])
  );

  // Previous 7 days ordered from yesterday backwards (strictly excluding today)
  const trendData = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysStr(today, -(i + 1));
    const row = dailyMap.get(date);
    const present = row?.present ?? 0;
    const incomplete = row?.incomplete ?? 0;
    const absent = Math.max(0, expectedPerDay - present - incomplete);
    return {
      date: date.slice(5),
      present,
      incomplete,
      absent,
    };
  });

  const columns: TableColumn<AttendanceRecord>[] = [
    {
      key: "employee",
      header: "Employee",
      render: (r) => (
        <div className={styles.empCell}>
          <Avatar name={r.employee_name ?? `Employee #${r.user_id}`} size="sm" />
          <div>
            <div className={styles.empName}>
              {r.employee_name ?? `Employee #${r.user_id}`}
            </div>
            <div className={styles.subText}>{r.employee_code ?? "—"}</div>
          </div>
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (r) => <span className="tabular-nums">{r.date}</span>,
    },
    {
      key: "times",
      header: "Check-in / Check-out",
      render: (r) => (
        <div className="tabular-nums">
          <div>In: {formatTime(r.check_in_time)}</div>
          <div className={styles.subText}>Out: {formatTime(r.check_out_time)}</div>
        </div>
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
        <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
          <StatusBadge
            status={r.status.toLowerCase() as AttendanceStatus}
          />
          {r.is_late && <Badge label="Late" tone="warning" />}
        </span>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <PageHeader
        title="Attendance"
        description={
          summary
            ? `${summary.date} · ${summary.total_active_employees} active employees`
            : "Monitor daily check-ins, check-outs, and attendance trends."
        }
        breadcrumbs={[
          { label: "Admin", to: "/dashboard" },
          { label: "Attendance" },
        ]}
        actions={
          <div className={styles.dateNav}>
            <DatePicker
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Attendance date"
            />
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw size={14} />}
              loading={listQuery.isFetching || summaryQuery.isFetching}
              onClick={() => {
                void summaryQuery.refetch();
                void listQuery.refetch();
                void reportQuery.refetch();
              }}
            >
              Refresh
            </Button>
          </div>
        }
      />

      <section className={styles.kpiRow} aria-label="Today's attendance summary">
        <StatCard
          label="Present"
          value={summary?.present ?? 0}
          icon={<CalendarCheck2 size={18} />}
          tone="success"
          description="Checked in & out"
        />
        <StatCard
          label="Incomplete"
          value={summary?.incomplete ?? 0}
          icon={<Clock size={18} />}
          tone="warning"
          description="Checked in, awaiting check-out"
        />
        <StatCard
          label="Absent"
          value={summary?.absent ?? 0}
          icon={<AlertCircle size={18} />}
          tone="error"
          description={`${summary?.upcoming ?? 0} upcoming`}
        />
        <StatCard
          label="Active Employees"
          value={summary?.total_active_employees ?? 0}
          icon={<Users size={18} />}
          tone="primary"
          description={
            summary
              ? `${summary.total_working_hours}h total logged today`
              : undefined
          }
        />
      </section>

      <DataTable
        columns={columns}
        data={items}
        rowKey={(r) => r.id}
        loading={listQuery.isPending}
        error={
          listQuery.isError
            ? isApiError(listQuery.error)
              ? listQuery.error.message
              : "Unable to load attendance records."
            : null
        }
        onRetry={() => void listQuery.refetch()}
        emptyTitle="No attendance records for this date"
        emptyDescription="Select another date or clear filters to inspect records."
        toolbar={
          <div className={styles.toolbar}>
            <div className={styles.filterRow}>
              <div className={styles.selectBox}>
                <Select
                  value={employeeId}
                  onChange={(e) => {
                    setEmployeeId(e.target.value);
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
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDateFilter(todayStr());
                  setStatusFilter("");
                  setEmployeeId("");
                  setPage(1);
                }}
              >
                Reset to today
              </Button>
            </div>

            <div className={styles.pills} role="group" aria-label="Status filter">
              {(
                [
                  { key: "", label: "All" },
                  { key: "Present", label: "Present" },
                  { key: "Incomplete", label: "Incomplete" },
                  { key: "Absent", label: "Absent" },
                  { key: "Upcoming", label: "Upcoming" },
                ] as const
              ).map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setStatusFilter(p.key);
                    setPage(1);
                  }}
                  className={`${styles.pill} ${
                    statusFilter === p.key ? styles.pillActive : ""
                  }`}
                >
                  {p.label}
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
        rowActions={(r) => (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Eye size={14} />}
            onClick={() => setSelected(r)}
          >
            Details
          </Button>
        )}
      />

      <Card
        title="Last 7 Days Attendance Trend"
        subtitle={`Previous 7 days (${trendFrom} to ${trendTo}, excluding today)`}
      >
        {reportQuery.isPending ? (
          <Skeleton height={220} />
        ) : trendData.length === 0 ? (
          <EmptyState title="No historical attendance data in this range" />
        ) : (
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={trendData}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E8EF" vertical={false} />
                <XAxis
                  dataKey="date"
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
                <Tooltip />
                <Legend />
                <Bar dataKey="present" name="Present" fill="#16865C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="incomplete" name="Incomplete" fill="#D99024" radius={[4, 4, 0, 0]} />
                <Bar dataKey="absent" name="Absent" fill="#D94F4F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `${selected.employee_name ?? `Employee #${selected.user_id}`} — ${selected.date}`
            : "Attendance Details"
        }
        size="lg"
      >
        {selected && (
          <div>
            <div className={styles.detailGrid}>
              <div className={styles.detailBox}>
                <div className={styles.detailLabel}>Check-in Time</div>
                <div className={styles.detailValue}>
                  {formatTime(selected.check_in_time)}
                </div>
                {selected.check_in_latitude != null && (
                  <div className={styles.subText} style={{ marginTop: 4 }}>
                    <MapPin size={11} style={{ verticalAlign: "middle" }} />{" "}
                    {selected.check_in_latitude.toFixed(5)},{" "}
                    {selected.check_in_longitude?.toFixed(5)}
                  </div>
                )}
              </div>
              <div className={styles.detailBox}>
                <div className={styles.detailLabel}>Check-out Time</div>
                <div className={styles.detailValue}>
                  {formatTime(selected.check_out_time)}
                </div>
                {selected.check_out_latitude != null && (
                  <div className={styles.subText} style={{ marginTop: 4 }}>
                    <MapPin size={11} style={{ verticalAlign: "middle" }} />{" "}
                    {selected.check_out_latitude.toFixed(5)},{" "}
                    {selected.check_out_longitude?.toFixed(5)}
                  </div>
                )}
              </div>
            </div>
            <AttendanceMapPreview record={selected} />
          </div>
        )}
      </Modal>
    </div>
  );
}
