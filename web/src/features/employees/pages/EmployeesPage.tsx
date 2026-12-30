import { useState } from "react";
import toast from "react-hot-toast";
import { Eye, Pencil, Smartphone, UserPlus } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { ConfirmDialog } from "../../../components/feedback/Modal";
import { SearchInput, TextInput } from "../../../components/forms/FormControls";
import { PageHeader } from "../../../components/navigation/PageHeader";
import {
  DataTable,
  type SortDirection,
  type TableColumn,
} from "../../../components/table/DataTable";
import { Avatar } from "../../../components/ui/Avatar";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { isApiError } from "../../../services/apiError";
import { useDashboardOverview } from "../../dashboard/hooks/useDashboard";
import { CredentialsModal } from "../components/CredentialsModal";
import {
  AddEmployeeModal,
  EditEmployeeModal,
} from "../components/EmployeeFormModal";
import {
  useEmployeesList,
  useToggleEmployeeStatus,
} from "../hooks/useEmployees";
import type {
  CreateEmployeeResponse,
  Employee,
  EmployeeListParams,
} from "../types/employee.types";
import styles from "./EmployeesPage.module.css";

type StatusFilter = "all" | "active" | "inactive";

export function EmployeesPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [designation, setDesignation] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<EmployeeListParams["sort_by"]>("id");
  const [sortOrder, setSortOrder] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [createdResult, setCreatedResult] =
    useState<CreateEmployeeResponse | null>(null);
  const [statusTarget, setStatusTarget] = useState<Employee | null>(null);

  const overviewQuery = useDashboardOverview();
  const counts = overviewQuery.data?.data.employees;

  const listQuery = useEmployeesList({
    search,
    designation,
    is_active:
      statusFilter === "active"
        ? "true"
        : statusFilter === "inactive"
          ? "false"
          : undefined,
    sort_by: sortBy,
    sort_order: sortOrder,
    page,
    limit: 10,
  });

  const toggleStatusMutation = useToggleEmployeeStatus();

  const items = listQuery.data?.data.items ?? [];
  const pagination = listQuery.data?.data.pagination;

  const handleSort = (key: string) => {
    const allowed: Array<EmployeeListParams["sort_by"]> = [
      "name",
      "employee_code",
      "email",
      "designation",
      "is_active",
    ];
    const nextKey = allowed.includes(key as EmployeeListParams["sort_by"])
      ? (key as EmployeeListParams["sort_by"])
      : "id";
    if (sortBy === nextKey) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(nextKey);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const handleConfirmStatus = async () => {
    if (!statusTarget) return;
    const nextActive = !statusTarget.is_active;
    try {
      await toggleStatusMutation.mutateAsync({
        id: statusTarget.id,
        isActive: nextActive,
      });
      toast.success(
        nextActive
          ? `${statusTarget.name} activated.`
          : `${statusTarget.name} deactivated.`
      );
      setStatusTarget(null);
    } catch (err) {
      toast.error(
        isApiError(err) ? err.message : "Unable to update account status."
      );
    }
  };

  const columns: TableColumn<Employee>[] = [
    {
      key: "name",
      header: "Employee",
      sortable: true,
      render: (emp) => (
        <div className={styles.empCell}>
          <Avatar name={emp.name} size="sm" />
          <div>
            <div className={styles.empName}>{emp.name}</div>
            <div className={styles.empCode}>{emp.employee_code ?? "—"}</div>
          </div>
        </div>
      ),
    },
    {
      key: "designation",
      header: "Designation",
      sortable: true,
      render: (emp) => emp.designation ?? "Employee",
    },
    {
      key: "email",
      header: "Contact",
      sortable: true,
      render: (emp) => (
        <div>
          <div className="tabular-nums">{emp.phone ?? "—"}</div>
          <div className={styles.contactSub}>{emp.email}</div>
        </div>
      ),
    },
    {
      key: "device",
      header: "Device",
      render: (emp) => (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Smartphone
            size={14}
            color={
              emp.has_device_registered
                ? "var(--color-accent)"
                : "var(--color-text-muted)"
            }
          />
          <span style={{ fontSize: "var(--text-xs)" }}>
            {emp.has_device_registered ? "Bound" : "Not bound"}
          </span>
        </span>
      ),
    },
    {
      key: "is_active",
      header: "Status",
      sortable: true,
      render: (emp) => (
        <Badge
          label={emp.is_active ? "Active" : "Inactive"}
          tone={emp.is_active ? "success" : "neutral"}
          dot
        />
      ),
    },
  ];

  const subtitle = counts
    ? `${counts.total} employees · ${counts.active} active · ${counts.inactive} inactive`
    : "Manage employee accounts, status, and device bindings.";

  return (
    <div className={styles.page}>
      <PageHeader
        title="Employees"
        description={subtitle}
        breadcrumbs={[{ label: "Admin", to: "/dashboard" }, { label: "Employees" }]}
        actions={
          <Button leftIcon={<UserPlus size={16} />} onClick={() => setAddOpen(true)}>
            Add Employee
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        rowKey={(r) => r.id}
        loading={listQuery.isPending}
        error={
          listQuery.isError
            ? isApiError(listQuery.error)
              ? listQuery.error.message
              : "Unable to load employees."
            : null
        }
        onRetry={() => void listQuery.refetch()}
        sortBy={sortBy}
        sortDirection={sortOrder}
        onSortChange={handleSort}
        emptyTitle="No employees found"
        emptyDescription="Try clearing your filters or add a new employee account."
        emptyAction={
          <Button size="sm" onClick={() => setAddOpen(true)}>
            Add Employee
          </Button>
        }
        toolbar={
          <div className={styles.toolbar}>
            <div className={styles.searchGroup}>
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
                  placeholder="Search by name, code, or email..."
                />
              </div>
              <div className={styles.designationBox}>
                <TextInput
                  value={designation}
                  onChange={(e) => {
                    setDesignation(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter designation..."
                  aria-label="Filter by designation"
                />
              </div>
            </div>

            <div className={styles.statusPills} role="group" aria-label="Account status filter">
              {(
                [
                  { key: "all", label: counts ? `All (${counts.total})` : "All" },
                  {
                    key: "active",
                    label: counts ? `Active (${counts.active})` : "Active",
                  },
                  {
                    key: "inactive",
                    label: counts ? `Inactive (${counts.inactive})` : "Inactive",
                  },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(pill.key);
                    setPage(1);
                  }}
                  className={`${styles.pill} ${
                    statusFilter === pill.key ? styles.pillActive : ""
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
        rowActions={(emp) => (
          <div className={styles.actionsRow}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Eye size={14} />}
              onClick={() => navigate(`/employees/${emp.id}`)}
            >
              View
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Edit ${emp.name}`}
              onClick={() => setEditingEmployee(emp)}
            >
              <Pencil size={14} />
            </Button>
            <Button
              variant={emp.is_active ? "outline" : "primary"}
              size="sm"
              onClick={() => setStatusTarget(emp)}
            >
              {emp.is_active ? "Deactivate" : "Activate"}
            </Button>
          </div>
        )}
      />

      <AddEmployeeModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={(result) => setCreatedResult(result)}
      />

      <EditEmployeeModal
        open={Boolean(editingEmployee)}
        employee={editingEmployee}
        onClose={() => setEditingEmployee(null)}
        onUpdated={() => toast.success("Employee details updated.")}
      />

      <CredentialsModal
        data={createdResult}
        onClose={() => setCreatedResult(null)}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={() => void handleConfirmStatus()}
        loading={toggleStatusMutation.isPending}
        destructive={Boolean(statusTarget?.is_active)}
        title={
          statusTarget?.is_active
            ? "Deactivate employee account?"
            : "Activate employee account?"
        }
        description={
          statusTarget?.is_active
            ? `${statusTarget.name} will no longer be able to sign in to the mobile app. Historical tasks and attendance records are preserved.`
            : `${statusTarget?.name} will be able to sign in to the WorkSphere mobile app again.`
        }
        confirmLabel={statusTarget?.is_active ? "Deactivate" : "Activate"}
      />
    </div>
  );
}
