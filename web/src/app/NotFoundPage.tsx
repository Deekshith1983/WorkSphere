import { ArrowLeft, Compass } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "var(--space-6)",
        backgroundColor: "var(--color-bg)",
      }}
    >
      <Card style={{ maxWidth: 460, width: "100%", textAlign: "center" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "var(--space-3)",
            padding: "var(--space-4) 0",
          }}
        >
          <span
            style={{
              width: 56,
              height: 56,
              borderRadius: "var(--radius-full)",
              backgroundColor: "var(--color-surface-muted)",
              color: "var(--color-primary)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Compass size={28} aria-hidden="true" />
          </span>
          <p
            style={{
              fontSize: "var(--text-sm)",
              fontWeight: "var(--weight-semibold)",
              color: "var(--color-accent)",
            }}
          >
            404 · Page Not Found
          </p>
          <h1 style={{ fontSize: "var(--text-xl)", color: "var(--color-primary)" }}>
            We could not find that page
          </h1>
          <p
            style={{
              fontSize: "var(--text-sm)",
              color: "var(--color-text-secondary)",
            }}
          >
            The route you requested does not exist or may have been moved.
          </p>
          <Button
            leftIcon={<ArrowLeft size={16} />}
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </Button>
        </div>
      </Card>
    </main>
  );
}
