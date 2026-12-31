import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Link2,
  MapPin,
  UserCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { SearchInput, Select } from "../../../components/forms/FormControls";
import { PageHeader } from "../../../components/navigation/PageHeader";
import {
  DataTable,
  type TableColumn,
} from "../../../components/table/DataTable";
import { Avatar } from "../../../components/ui/Avatar";
import {
  Badge,
  DerivedOverdueBadge,
  StatusBadge,
  type IssueStatus,
} from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { StatCard } from "../../../components/ui/Card";
import { isApiError } from "../../../services/apiError";
import { useDashboardOverview } from "../../dashboard/hooks/useDashboard";
import { useEmployeesList } from "../../employees/hooks/useEmployees";
import { useIssuesList } from "../hooks/useIssues";
import type { IssueItem, IssueLifecycleStatus } from "../types/issue.types";
import styles from "./IssuesPage.module.css";

function mapIssueBadge(status: IssueLifecycleStatus): IssueStatus {
  if (status === "resolved" || status === "closed") return "completed";
  return status;
}

function isIssueOverdue(issue: IssueItem): boolean {
  if (
    issue.status === "completed" ||
    issue.status === "resolved" ||
    issue.status === "closed"
  ) {
    return false;
  }
  if (!issue.due_at) return false;
  return new Date(issue.due_at).getTime() < Date.now();
}

export function IssuesPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | IssueLifecycleStatus>("");
  const [assignedTo, setAssignedTo] = useState("");
  const [reportedBy, setReportedBy] = useState("");
  const [page, setPage] = useState(1);

  const overviewQuery = useDashboardOverview();
  const counts = overviewQuery.data?.data.issues;

  const employeesQuery = useEmployeesList({ limit: 100, sort_by: "name" });
  const listQuery = useIssuesList({
    search,
    status: statusFilter || undefined,
    assigned_to: assignedTo ? Number(assignedTo) : undefined,
    reported_by: reportedBy ? Number(reportedBy) : undefined,
    page,
    limit: 10,
  });

  const items = listQuery.data?.data.items ?? [];
  const pagination = listQuery.data?.data.pagination;

  const completedTotal = counts
    ? counts.completed + counts.resolved + counts.closed
    : 0;

  const columns: TableColumn<IssueItem>[] = [
    {
      key: "title",
      header: "Issue",
      render: (i) => (
        <div
          onClick={() => navigate(`/issues/${i.id}`)}
          style={{ cursor: "pointer" }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              navigate(`/issues/${i.id}`);
            }
          }}
        >
          <div className={styles.issueTitle}>{i.title}</div>
          <div className={styles.issueMeta}>
            #ISS-{i.id}
            {i.latitude != null && i.longitude != null ? (
              <span
                style={{
                  marginLeft: 8,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 3,
                }}
              >
                <MapPin size={11} /> GPS attached
              </span>
            ) : null}
            {i.linked_task_id ? (
              <span
                style={{
                  marginLeft: 8,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 3,
                  color: "var(--color-accent)",
                }}
              >
                <Link2 size={11} /> Task #TSK-{i.linked_task_id}
              </span>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: "reporter",
      header: "Reported By",
      render: (i) => (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <Avatar name={i.reported_by_name ?? "Employee"} size="sm" />
          <span>{i.reported_by_name ?? `Employee #${i.reported_by}`}</span>
        </span>
      ),
    },
    {
      key: "assignee",
      header: "Assigned To",
      render: (i) =>
        i.assigned_to ? (
          <span>{i.assigned_to_name ?? `Employee #${i.assigned_to}`}</span>
        ) : (
          <Badge label="Unassigned" tone="neutral" />
        ),
    },
    {
      key: "dates",
      header: "Reported / Deadline",
      render: (i) => (
        <div className="tabular-nums">
          <div>{i.created_at.slice(0, 10)}</div>
          <div className={styles.issueMeta}>
            {i.due_at ? `Due ${i.due_at.slice(0, 10)}` : "No deadline"}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (i) => (
        <span style={{ display: "inline-flex", gap: 5, flexWrap: "wrap" }}>
          <StatusBadge status={mapIssueBadge(i.status)} />
          {isIssueOverdue(i) && <DerivedOverdueBadge />}
        </span>
      ),
    },
  ];

  const employeeOptions = (employeesQuery.data?.data.items ?? []).map((e) => ({
    value: String(e.id),
    label: e.name,
  }));

  return (
    <div className={styles.page}>
      <PageHeader
        title="Issues"
        description={
          counts
            ? `${counts.total} total issues · ${counts.reported} awaiting assignment · ${counts.in_progress} in progress`
            : "Triage reported issues, assign employees, or convert eligible issues into tasks."
        }
        breadcrumbs={[{ label: "Admin", to: "/dashboard" }, { label: "Issues" }]}
      />

      <section className={styles.kpiRow} aria-label="Issue statistics">
        <StatCard
          label="Total Issues"
          value={counts?.total ?? 0}
          icon={<AlertTriangle size={18} />}
          tone="primary"
          description={`${counts?.reported ?? 0} awaiting assignment`}
        />
        <StatCard
          label="Assigned"
          value={counts?.assigned ?? 0}
          icon={<UserCheck size={18} />}
          tone="accent"
          description="Assigned to employees"
        />
        <StatCard
          label="In Progress"
          value={counts?.in_progress ?? 0}
          icon={<Clock size={18} />}
          tone="warning"
          description={`${counts?.overdue ?? 0} overdue`}
        />
        <StatCard
          label="Completed"
          value={completedTotal}
          icon={<CheckCircle2 size={18} />}
          tone="success"
          description="Resolved issues"
        />
      </section>

      <DataTable
        columns={columns}
        data={items}
        rowKey={(i) => i.id}
        loading={listQuery.isPending}
        error={
          listQuery.isError
            ? isApiError(listQuery.error)
              ? listQuery.error.message
              : "Unable to load issues."
            : null
        }
        onRetry={() => void listQuery.refetch()}
        emptyTitle="No issues found"
        emptyDescription="Employee-reported workplace issues will appear here."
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
                  placeholder="Search issue title or description..."
                />
              </div>
              <div className={styles.selectBox}>
                <Select
                  value={reportedBy}
                  onChange={(e) => {
                    setReportedBy(e.target.value);
                    setPage(1);
                  }}
                  options={[
                    { value: "", label: "All reporters" },
                    ...employeeOptions,
                  ]}
                  aria-label="Filter by reporter"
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
                    { value: "", label: "All assignees" },
                    ...employeeOptions,
                  ]}
                  aria-label="Filter by assignee"
                />
              </div>
            </div>

            <div className={styles.pills} role="group" aria-label="Issue status filter">
              {(
                [
                  { key: "", label: `All (${counts?.total ?? 0})` },
                  { key: "reported", label: `Reported (${counts?.reported ?? 0})` },
                  { key: "assigned", label: `Assigned (${counts?.assigned ?? 0})` },
                  {
                    key: "in_progress",
                    label: `In Progress (${counts?.in_progress ?? 0})`,
                  },
                  { key: "completed", label: `Completed (${completedTotal})` },
                ] as Array<{ key: "" | IssueLifecycleStatus; label: string }>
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
        rowActions={(i) => (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Eye size={14} />}
            onClick={() => navigate(`/issues/${i.id}`)}
          >
            {i.status === "reported" ? "Review" : "View"}
          </Button>
        )}
      />
    </div>
  );
}
