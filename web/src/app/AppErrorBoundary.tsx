import { Component, type ErrorInfo, type ReactNode } from "react";

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "An unexpected application error occurred.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Unhandled UI error:", error, info.componentStack);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "2rem",
            backgroundColor: "var(--color-canvas)",
          }}
        >
          <section
            role="alert"
            style={{
              maxWidth: "460px",
              width: "100%",
              padding: "2rem",
              borderRadius: "var(--radius-lg)",
              backgroundColor: "var(--color-surface)",
              border: "1px solid var(--color-line)",
              boxShadow: "var(--shadow-md)",
            }}
          >
            <h1 style={{ margin: "0 0 0.5rem", fontSize: "1.25rem" }}>
              Something went wrong
            </h1>
            <p
              style={{
                margin: "0 0 1.25rem",
                color: "var(--color-muted)",
                fontSize: "0.95rem",
              }}
            >
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                padding: "0.6rem 1.1rem",
                borderRadius: "var(--radius-sm)",
                border: "none",
                backgroundColor: "var(--color-teal)",
                color: "var(--color-on-ink)",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reload page
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
