import type { LucideIcon } from "lucide-react";

import { PageHeader } from "./PageHeader";
import { Card } from "../ui/Card";

export interface ModulePlaceholderPageProps {
  title: string;
  description: string;
  icon: LucideIcon;
  moduleNote?: string;
}

export function ModulePlaceholderPage({
  title,
  description,
  icon: Icon,
  moduleNote,
}: ModulePlaceholderPageProps) {
  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: "Admin", to: "/dashboard" }, { label: title }]}
      />
      <Card>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-4)",
            padding: "var(--space-4) 0",
          }}
        >
          <span
            style={{
              width: 48,
              height: 48,
              borderRadius: "var(--radius-lg)",
              backgroundColor: "var(--color-accent-soft)",
              color: "var(--color-accent)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Icon size={22} aria-hidden="true" />
          </span>
          <div>
            <h2
              style={{
                fontSize: "var(--text-md)",
                fontWeight: "var(--weight-semibold)",
                color: "var(--color-text)",
              }}
            >
              {title} module ready
            </h2>
            <p
              style={{
                marginTop: "var(--space-1)",
                fontSize: "var(--text-sm)",
                color: "var(--color-text-secondary)",
              }}
            >
              {moduleNote ??
                "This page is connected to the WorkSphere Admin layout and routing shell. Business functionality will be implemented in its dedicated step."}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
