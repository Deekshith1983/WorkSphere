import type { ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Inbox,
  Info,
} from "lucide-react";

import { Button } from "../ui/Button";
import styles from "./Feedback.module.css";

export type AlertTone = "success" | "warning" | "error" | "info";

export interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
}

const ALERT_ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
  info: Info,
};

export function Alert({ tone = "info", title, children }: AlertProps) {
  const Icon = ALERT_ICONS[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`${styles.alert} ${styles[tone]}`}
    >
      <Icon size={18} className={styles.alertIcon} aria-hidden="true" />
      <div className={styles.alertBody}>
        {title && <p className={styles.alertTitle}>{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  rounded?: boolean;
}

export function Skeleton({ width = "100%", height = 16, rounded }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={styles.skeleton}
      style={{
        width,
        height,
        borderRadius: rounded ? "var(--radius-full)" : undefined,
      }}
    />
  );
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className={styles.stateBox}>
      <span className={styles.stateIcon}>
        {icon ?? <Inbox size={22} aria-hidden="true" />}
      </span>
      <h3 className={styles.stateTitle}>{title}</h3>
      {description && <p className={styles.stateDesc}>{description}</p>}
      {action}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div role="alert" className={styles.stateBox}>
      <span className={`${styles.stateIcon} ${styles.stateIconError}`}>
        <AlertCircle size={22} aria-hidden="true" />
      </span>
      <h3 className={styles.stateTitle}>{title}</h3>
      <p className={styles.stateDesc}>{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
