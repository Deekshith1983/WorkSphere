import { useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowRight,
  KeyRound,
  Pencil,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { ErrorState, Skeleton } from "../../../components/feedback/Feedback";
import { ConfirmDialog } from "../../../components/feedback/Modal";
import { PageHeader } from "../../../components/navigation/PageHeader";
import { Avatar } from "../../../components/ui/Avatar";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card, InfoCard } from "../../../components/ui/Card";
import { isApiError } from "../../../services/apiError";
import { EditEmployeeModal } from "../components/EmployeeFormModal";
import {
  useEmployeeDetails,
  useEmployeePerformance,
  useResetEmployeeDevice,
  useToggleEmployeeStatus,
} from "../hooks/useEmployees";
import { employeeService } from "../services/employeeService";
import styles from "./EmployeeDetailsPage.module.css";

export function EmployeeDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const employeeId = Number(id);

  const detailQuery = useEmployeeDetails(employeeId);
  const perfQuery = useEmployeePerformance(employeeId);
  const resetDeviceMutation = useResetEmployeeDevice();
  const toggleStatusMutation = useToggleEmployeeStatus();

  const [editOpen, setEditOpen] = useState(false);
  const [resetDeviceOpen, setResetDeviceOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [resetPwdOpen, setResetPwdOpen] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const emp = detailQuery.data?.data;
  const perf = perfQuery.data?.data.employee;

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

  const handleSendPasswordReset = async () => {
    setSendingReset(true);
    try {
      await employeeService.sendPasswordResetEmail(emp.email);
      toast.success(`Password reset link sent to ${emp.email}.`);
      setResetPwdOpen(false);
    } catch (err) {
      toast.error(
        isApiError(err) ? err.message : "Unable to send password reset email."
      );
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title={emp.name}
        description={`${emp.employee_code ?? "—"} · ${emp.designation ?? "Employee"}`}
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
              leftIcon={<RotateCcw size={14} />}
              disabled={!emp.has_device_registered}
              onClick={() => setResetDeviceOpen(true)}
            >
              Reset device
            </Button>
            <Button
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
                  {perf ? perf.total_tasks : "—"}
                </div>
                <div className={styles.heroStatLabel}>Tasks (Month)</div>
              </div>
              <div>
                <div className={styles.heroStatVal}>
                  {perf ? perf.approved_tasks : "—"}
                </div>
                <div className={styles.heroStatLabel}>Approved</div>
              </div>
              <div>
                <div className={styles.heroStatVal}>
                  {perf ? perf.present_days : "—"}
                </div>
                <div className={styles.heroStatLabel}>Present Days</div>
              </div>
            </div>
          </section>

          <InfoCard
            title="Profile & Contact"
            headerAction={
              <Button variant="ghost" size="sm" onClick={() => setEditOpen(true)}>
                Edit
              </Button>
            }
            items={[
              { label: "Employee ID", value: emp.employee_code ?? "—" },
              { label: "Email", value: emp.email },
              { label: "Phone", value: emp.phone ?? "Not set" },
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

          <Card title="Registered Device">
            <div className={styles.deviceBox}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Smartphone size={18} color="var(--color-primary)" />
                <strong style={{ fontSize: "var(--text-sm)" }}>
                  {emp.has_device_registered
                    ? "Device Bound"
                    : "No Device Bound"}
                </strong>
              </span>
              <Badge
                label={emp.has_device_registered ? "Bound" : "Unbound"}
                tone={emp.has_device_registered ? "accent" : "neutral"}
              />
            </div>
            <p className={styles.deviceNote}>
              WorkSphere enforces one registered device per employee. Resetting
              clears the current binding and push tokens so they can sign in on
              a replacement phone.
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

        {/* Right column */}
        <div className={styles.rightCol}>
          <Card
            title="Current Month Performance"
            subtitle={
              perfQuery.data?.data.range
                ? `${perfQuery.data.data.range.from_date} to ${perfQuery.data.data.range.to_date}`
                : "Task & attendance summary"
            }
            headerAction={
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight size={14} />}
                onClick={() => navigate("/tasks")}
              >
                Go to Tasks
              </Button>
            }
          >
            {perf ? (
              <div className={styles.perfGrid}>
                <div className={styles.perfBox}>
                  <div className={styles.perfValue}>{perf.total_tasks}</div>
                  <div className={styles.perfLabel}>Total Tasks</div>
                </div>
                <div className={styles.perfBox}>
                  <div className={styles.perfValue}>{perf.in_progress_tasks}</div>
                  <div className={styles.perfLabel}>In Progress</div>
                </div>
                <div className={styles.perfBox}>
                  <div className={styles.perfValue}>{perf.submitted_tasks}</div>
                  <div className={styles.perfLabel}>Submitted</div>
                </div>
                <div className={styles.perfBox}>
                  <div className={styles.perfValue}>{perf.overdue_tasks}</div>
                  <div className={styles.perfLabel}>Overdue</div>
                </div>
                <div className={styles.perfBox}>
                  <div className={styles.perfValue}>{perf.present_days}</div>
                  <div className={styles.perfLabel}>Present Days</div>
                </div>
                <div className={styles.perfBox}>
                  <div className={styles.perfValue}>{perf.incomplete_days}</div>
                  <div className={styles.perfLabel}>Incomplete Days</div>
                </div>
              </div>
            ) : (
              <Skeleton height={120} />
            )}
          </Card>

          <Card
            title="Account Security & Actions"
            subtitle="Administrative controls for this employee"
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-3)" }}>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<KeyRound size={14} />}
                onClick={() => setResetPwdOpen(true)}
              >
                Send Password Reset Email
              </Button>
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ArrowRight size={14} />}
                onClick={() => navigate("/attendance")}
              >
                View Attendance Records
              </Button>
              <Button
                variant={emp.is_active ? "destructive" : "primary"}
                size="sm"
                onClick={() => setStatusOpen(true)}
              >
                {emp.is_active ? "Deactivate Account" : "Activate Account"}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <EditEmployeeModal
        open={editOpen}
        employee={emp}
        onClose={() => setEditOpen(false)}
        onUpdated={() => toast.success("Employee details updated.")}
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

      <ConfirmDialog
        open={resetPwdOpen}
        onClose={() => setResetPwdOpen(false)}
        onConfirm={() => void handleSendPasswordReset()}
        loading={sendingReset}
        title="Send password reset email?"
        description={`We'll email a single-use 15-minute password reset link to ${emp.email}. Their existing password will remain hidden.`}
        confirmLabel="Send reset link"
      />
    </div>
  );
}
