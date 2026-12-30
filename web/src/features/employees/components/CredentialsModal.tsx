import toast from "react-hot-toast";
import { Copy, MailCheck, MailWarning } from "lucide-react";

import { Alert } from "../../../components/feedback/Feedback";
import { Modal } from "../../../components/feedback/Modal";
import { Button } from "../../../components/ui/Button";
import type { CreateEmployeeResponse } from "../types/employee.types";

export interface CredentialsModalProps {
  data: CreateEmployeeResponse | null;
  onClose: () => void;
}

export function CredentialsModal({ data, onClose }: CredentialsModalProps) {
  if (!data) return null;

  const copyText = (label: string, value: string) => {
    void navigator.clipboard.writeText(value).then(() => {
      toast.success(`${label} copied`);
    });
  };

  return (
    <Modal
      open={Boolean(data)}
      onClose={onClose}
      title="Employee Account Created"
      description="Share these temporary credentials securely if needed. The employee must change their password on first login."
      size="sm"
      footer={<Button onClick={onClose}>Done</Button>}
    >
      <div style={{ display: "grid", gap: "var(--space-4)" }}>
        {data.credentials_email_sent ? (
          <Alert tone="success" title="Credentials emailed">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <MailCheck size={15} /> Sent to <strong>{data.employee.email}</strong>
            </span>
          </Alert>
        ) : (
          <Alert tone="warning" title="Email not sent">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <MailWarning size={15} /> Please share the temporary password below manually.
            </span>
          </Alert>
        )}

        <div
          style={{
            display: "grid",
            gap: "var(--space-3)",
            padding: "var(--space-4)",
            borderRadius: "var(--radius-md)",
            backgroundColor: "var(--color-bg)",
            border: "var(--border-default)",
          }}
        >
          <div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-secondary)" }}>
              Employee ID
            </div>
            <div style={{ fontWeight: 600 }}>{data.employee.employee_code}</div>
          </div>

          <div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-secondary)" }}>
              Email
            </div>
            <div style={{ fontWeight: 600 }}>{data.employee.email}</div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "var(--space-2)",
            }}
          >
            <div>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-secondary)" }}>
                Temporary Password
              </div>
              <code
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "var(--text-sm)",
                  fontWeight: 700,
                  color: "var(--color-accent)",
                }}
              >
                {data.temporary_password}
              </code>
            </div>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Copy size={13} />}
              onClick={() => copyText("Password", data.temporary_password)}
            >
              Copy
            </Button>
          </div>

          <div style={{ fontSize: "var(--text-xs)", color: "var(--color-warning)" }}>
            <strong>First-login deadline:</strong>{" "}
            {new Date(data.temporary_password_expires_at).toLocaleString()} (2 days)
          </div>
        </div>
      </div>
    </Modal>
  );
}
