import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  CalendarCheck2,
  ClipboardList,
  MoreHorizontal,
  Plus,
  Trash2,
  Users,
} from "lucide-react";

import { Alert, EmptyState, ErrorState, Skeleton } from "../components/feedback/Feedback";
import { DropdownMenu, Popover } from "../components/feedback/Menu";
import { ConfirmDialog, Modal } from "../components/feedback/Modal";
import {
  Checkbox,
  DatePicker,
  DateRangePicker,
  FilterBar,
  PasswordInput,
  Radio,
  SearchInput,
  Select,
  Switch,
  Textarea,
  TextInput,
} from "../components/forms/FormControls";
import { Breadcrumbs } from "../components/navigation/Breadcrumbs";
import { DataTable, type SortDirection, type TableColumn } from "../components/table/DataTable";
import { Avatar } from "../components/ui/Avatar";
import {
  DerivedOverdueBadge,
  PriorityBadge,
  RejectionBadge,
  StatusBadge,
  type PriorityLevel,
  type RejectionStatus,
  type TaskStatus,
} from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card, InfoCard, StatCard } from "../components/ui/Card";
import { Tabs } from "../components/ui/Tabs";
import { Tooltip } from "../components/ui/Tooltip";
import { env } from "../config/env";
import { useBackendHealth } from "../hooks/useBackendHealth";
import { isApiError } from "../services/apiError";
import styles from "./FoundationPage.module.css";

interface SampleTask {
  id: number;
  title: string;
  assignee: string;
  status: TaskStatus;
  priority: PriorityLevel;
  overdue: boolean;
  rejection: RejectionStatus;
  due: string;
}

const SAMPLE_TASKS: SampleTask[] = [
  {
    id: 101,
    title: "Indiranagar Metro Site Inspection",
    assignee: "Rohan Sharma",
    status: "in_progress",
    priority: "High",
    overdue: true,
    rejection: "none",
    due: "2026-12-29",
  },
  {
    id: 102,
    title: "Panel Breaker Calibration",
    assignee: "Priya Nair",
    status: "submitted",
    priority: "Medium",
    overdue: false,
    rejection: "none",
    due: "2026-12-30",
  },
  {
    id: 103,
    title: "Safety Signage Audit",
    assignee: "Arjun Rao",
    status: "assigned",
    priority: "Low",
    overdue: false,
    rejection: "pending",
    due: "2027-01-02",
  },
];

const SWATCHES = [
  { name: "Primary", hex: "#172B4D" },
  { name: "Secondary", hex: "#315B91" },
  { name: "Accent", hex: "#18A999" },
  { name: "Background", hex: "#F5F7FA" },
  { name: "Surface", hex: "#FFFFFF" },
  { name: "Primary Text", hex: "#172033" },
  { name: "Secondary Text", hex: "#697586" },
  { name: "Success", hex: "#16865C" },
  { name: "Warning", hex: "#D99024" },
  { name: "Error", hex: "#D94F4F" },
  { name: "Border", hex: "#E3E8EF" },
];

export function FoundationPage() {
  const [activeTab, setActiveTab] = useState<"all" | "forms" | "feedback">("all");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("2026-12-01");
  const [dateTo, setDateTo] = useState("2026-12-31");
  const [toggleOn, setToggleOn] = useState(true);
  const [sortBy, setSortBy] = useState<string>("due");
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [selectedKeys, setSelectedKeys] = useState<Array<string | number>>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const healthQuery = useBackendHealth();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? SAMPLE_TASKS.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.assignee.toLowerCase().includes(q)
        )
      : SAMPLE_TASKS;
    return [...list].sort((a, b) => {
      const aVal = String(a[sortBy as keyof SampleTask] ?? "");
      const bVal = String(b[sortBy as keyof SampleTask] ?? "");
      return sortDir === "asc"
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal);
    });
  }, [search, sortBy, sortDir]);

  const columns: TableColumn<SampleTask>[] = [
    {
      key: "title",
      header: "Task",
      sortable: true,
      render: (row) => <strong>{row.title}</strong>,
    },
    {
      key: "assignee",
      header: "Assignee",
      sortable: true,
      render: (row) => (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <Avatar name={row.assignee} size="sm" />
          <span>{row.assignee}</span>
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
          <StatusBadge status={row.status} />
          {row.overdue && <DerivedOverdueBadge />}
          <RejectionBadge status={row.rejection} />
        </span>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: "due",
      header: "Due Date",
      align: "right",
      sortable: true,
      render: (row) => <span className="tabular-nums">{row.due}</span>,
    },
  ];

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir("asc");
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <Breadcrumbs items={[{ label: "Admin" }, { label: "Design System" }]} />
          <h1 className={styles.title}>{env.appName} — Component Library</h1>
          <p className={styles.subtitle}>
            Phase 4 · Step 2 showcase ({env.appEnv} · {env.apiBaseUrl})
          </p>
        </div>
        <div className={styles.row}>
          <Button variant="outline" onClick={() => setModalOpen(true)}>
            Open Modal
          </Button>
          <Button
            leftIcon={<Plus size={16} />}
            onClick={() => toast.success("Design system toast verified!")}
          >
            Trigger Toast
          </Button>
        </div>
      </header>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          { key: "all", label: "Overview", count: 3 },
          { key: "forms", label: "Form Controls" },
          { key: "feedback", label: "Feedback & States" },
        ]}
      />

      {activeTab === "all" && (
        <>
          <Card
            title="Backend Connectivity"
            subtitle={`GET ${env.apiBaseUrl}/health`}
            headerAction={
              <Button
                variant="outline"
                size="sm"
                loading={healthQuery.isFetching}
                onClick={() => void healthQuery.refetch()}
              >
                Re-check
              </Button>
            }
          >
            {healthQuery.isPending ? (
              <Skeleton width="45%" height={18} />
            ) : healthQuery.isError ? (
              <Alert tone="error" title="Backend unreachable">
                {isApiError(healthQuery.error)
                  ? healthQuery.error.message
                  : "Unable to connect to the backend."}
              </Alert>
            ) : (
              <Alert tone="success" title="Connected">
                Service: <strong>{healthQuery.data.data.service}</strong> ·
                Database: <strong>{healthQuery.data.data.database}</strong>
              </Alert>
            )}
          </Card>

          <section className={styles.statGrid}>
            <StatCard
              label="Total Employees"
              value={48}
              icon={<Users size={20} />}
              tone="primary"
              description="Active field & office staff"
            />
            <StatCard
              label="Active Tasks"
              value={19}
              icon={<ClipboardList size={20} />}
              tone="accent"
              description="Assigned, accepted & in progress"
            />
            <StatCard
              label="Present Today"
              value={42}
              icon={<CalendarCheck2 size={20} />}
              tone="success"
              description="87.5% attendance rate"
            />
            <StatCard
              label="Reported Issues"
              value={4}
              icon={<AlertTriangle size={20} />}
              tone="warning"
              description="Awaiting Admin triage"
            />
          </section>

          <Card title="Color Palette" subtitle="Shared with WorkSphere Mobile">
            <div className={styles.swatchGrid}>
              {SWATCHES.map((sw) => (
                <div key={sw.name} className={styles.swatch}>
                  <div
                    className={styles.swatchColor}
                    style={{ backgroundColor: sw.hex }}
                  />
                  <div className={styles.swatchMeta}>
                    <div className={styles.swatchName}>{sw.name}</div>
                    <div className={styles.swatchHex}>{sw.hex}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Buttons" subtitle="All variants, sizes, and states">
            <div className={styles.row}>
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button
                variant="destructive"
                leftIcon={<Trash2 size={15} />}
                onClick={() => setConfirmOpen(true)}
              >
                Destructive
              </Button>
              <Button loading>Loading</Button>
              <Button disabled>Disabled</Button>
              <Tooltip content="Compact icon tooltip">
                <Button size="sm" variant="outline">
                  Hover for tooltip
                </Button>
              </Tooltip>
              <Popover
                trigger={
                  <Button size="sm" variant="ghost">
                    Popover
                  </Button>
                }
              >
                <p style={{ fontSize: "var(--text-sm)" }}>
                  Lightweight contextual details inside a popover.
                </p>
              </Popover>
            </div>
          </Card>

          <Card title="Status & Priority Badges">
            <div className={styles.stack}>
              <div className={styles.row}>
                <StatusBadge status="assigned" />
                <StatusBadge status="accepted" />
                <StatusBadge status="in_progress" />
                <StatusBadge status="submitted" />
                <StatusBadge status="approved" />
                <DerivedOverdueBadge />
                <RejectionBadge status="pending" />
              </div>
              <div className={styles.row}>
                <StatusBadge status="reported" />
                <StatusBadge status="completed" />
                <StatusBadge status="present" />
                <StatusBadge status="incomplete" />
                <StatusBadge status="absent" />
                <StatusBadge status="upcoming" />
                <PriorityBadge priority="High" />
                <PriorityBadge priority="Medium" />
                <PriorityBadge priority="Low" />
              </div>
            </div>
          </Card>

          <DataTable
            columns={columns}
            data={filtered}
            rowKey={(r) => r.id}
            sortBy={sortBy}
            sortDirection={sortDir}
            onSortChange={handleSort}
            selectable
            selectedKeys={selectedKeys}
            onSelectionChange={setSelectedKeys}
            toolbar={
              <FilterBar>
                <SearchInput
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onClear={() => setSearch("")}
                  placeholder="Search sample tasks..."
                />
              </FilterBar>
            }
            pagination={{
              page: 1,
              totalPages: 1,
              totalItems: filtered.length,
              onPageChange: () => undefined,
            }}
            rowActions={() => (
              <DropdownMenu
                trigger={
                  <Button variant="ghost" size="sm" aria-label="Row actions">
                    <MoreHorizontal size={16} />
                  </Button>
                }
                items={[
                  {
                    key: "view",
                    label: "View details",
                    onSelect: () => toast("Preview action selected"),
                  },
                  {
                    key: "delete",
                    label: "Delete",
                    danger: true,
                    onSelect: () => setConfirmOpen(true),
                  },
                ]}
              />
            )}
          />

          <InfoCard
            title="Information Card Example"
            subtitle="Structured key-value record details"
            items={[
              { label: "Employee ID", value: "WS-1001" },
              { label: "Designation", value: "Field Engineer" },
              { label: "Status", value: <StatusBadge status="present" /> },
            ]}
          />
        </>
      )}

      {activeTab === "forms" && (
        <Card title="Form Controls" subtitle="Ready for React Hook Form & Zod">
          <div className={styles.formGrid}>
            <TextInput
              label="Full name"
              required
              placeholder="Rohan Sharma"
              helperText="Matches employee profile name"
            />
            <PasswordInput
              label="Temporary password"
              required
              placeholder="Enter password"
            />
            <Select
              label="Priority"
              placeholder="Choose priority"
              options={[
                { value: "High", label: "High" },
                { value: "Medium", label: "Medium" },
                { value: "Low", label: "Low" },
              ]}
            />
            <DatePicker label="Due date" />
            <TextInput
              label="Error state example"
              error="This field is required."
              defaultValue="Invalid input"
            />
            <TextInput label="Disabled example" disabled defaultValue="Read-only" />
          </div>
          <div style={{ marginTop: "var(--space-4)" }}>
            <DateRangePicker
              label="Reporting period"
              from={dateFrom}
              to={dateTo}
              onFromChange={setDateFrom}
              onToChange={setDateTo}
            />
          </div>
          <div style={{ marginTop: "var(--space-4)" }}>
            <Textarea
              label="Description"
              placeholder="Provide clear instructions for the employee..."
            />
          </div>
          <div className={styles.row} style={{ marginTop: "var(--space-4)" }}>
            <Checkbox label="Require location check" defaultChecked />
            <Radio name="scope" label="All employees" defaultChecked />
            <Radio name="scope" label="Individual" />
            <Switch
              label="Active account"
              checked={toggleOn}
              onChange={setToggleOn}
            />
          </div>
        </Card>
      )}

      {activeTab === "feedback" && (
        <div className={styles.stack}>
          <Alert tone="success" title="Success">
            Employee account created and temporary password prepared.
          </Alert>
          <Alert tone="warning" title="Warning">
            Pending rejection request requires Admin review.
          </Alert>
          <Alert tone="error" title="Error">
            Unable to connect to the backend API server.
          </Alert>
          <Card title="Skeleton Loader">
            <div className={styles.stack}>
              <Skeleton width="40%" height={20} />
              <Skeleton height={14} />
              <Skeleton width="75%" height={14} />
            </div>
          </Card>
          <Card title="Empty State">
            <EmptyState
              title="No tasks yet"
              description="Create your first task to assign work to an employee."
              action={<Button size="sm">Create Task</Button>}
            />
          </Card>
          <Card title="Error State">
            <ErrorState
              message="Request timed out while fetching records."
              onRetry={() => toast("Retrying...")}
            />
          </Card>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Standard Modal Dialog"
        description="Supports Escape key, backdrop click, and accessible labels."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Close
            </Button>
            <Button onClick={() => setModalOpen(false)}>Save</Button>
          </>
        }
      >
        <p>Reusable dialog body content for forms and detail views.</p>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          toast.success("Confirmed action executed.");
        }}
        title="Confirm destructive action"
        description="This action cannot be undone. Are you sure you want to proceed?"
        confirmLabel="Yes, delete"
        destructive
      />
    </main>
  );
}
