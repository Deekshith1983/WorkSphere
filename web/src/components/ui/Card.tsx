import type { HTMLAttributes, ReactNode } from "react";

import styles from "./Card.module.css";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
  title?: string;
  subtitle?: string;
  headerAction?: ReactNode;
}

export function Card({
  padding = "md",
  title,
  subtitle,
  headerAction,
  className,
  children,
  ...rest
}: CardProps) {
  const padClass =
    padding === "none"
      ? styles.paddingNone
      : padding === "sm"
        ? styles.paddingSm
        : padding === "lg"
          ? styles.paddingLg
          : styles.paddingMd;

  return (
    <section
      className={[styles.card, padClass, className ?? ""].filter(Boolean).join(" ")}
      {...rest}
    >
      {(title || subtitle || headerAction) && (
        <header className={styles.cardHeader}>
          <div>
            {title && <h2 className={styles.cardTitle}>{title}</h2>}
            {subtitle && <p className={styles.cardSubtitle}>{subtitle}</p>}
          </div>
          {headerAction}
        </header>
      )}
      {children}
    </section>
  );
}

export type StatTone = "primary" | "accent" | "success" | "warning" | "error";

export interface StatCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  tone?: StatTone;
  description?: string;
}

export function StatCard({
  label,
  value,
  icon,
  tone = "primary",
  description,
}: StatCardProps) {
  const toneClass =
    tone === "accent"
      ? styles.toneAccent
      : tone === "success"
        ? styles.toneSuccess
        : tone === "warning"
          ? styles.toneWarning
          : tone === "error"
            ? styles.toneError
            : styles.tonePrimary;

  return (
    <Card padding="md">
      <div className={styles.statTop}>
        <div>
          <p className={styles.statLabel}>{label}</p>
          <p className={styles.statValue}>{value}</p>
        </div>
        {icon && <span className={`${styles.statIcon} ${toneClass}`}>{icon}</span>}
      </div>
      {description && <p className={styles.statMeta}>{description}</p>}
    </Card>
  );
}

export interface InfoItem {
  label: string;
  value: ReactNode;
}

export interface InfoCardProps {
  title: string;
  subtitle?: string;
  headerAction?: ReactNode;
  items: InfoItem[];
}

export function InfoCard({ title, subtitle, headerAction, items }: InfoCardProps) {
  return (
    <Card title={title} subtitle={subtitle} headerAction={headerAction}>
      <dl className={styles.infoList}>
        {items.map((item) => (
          <div key={item.label} className={styles.infoRow}>
            <dt className={styles.infoLabel}>{item.label}</dt>
            <dd className={styles.infoValue}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
