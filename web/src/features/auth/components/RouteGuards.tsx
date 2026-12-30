import { Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuthStore } from "../store/authStore";

function AuthSplash() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.75rem",
        backgroundColor: "var(--color-bg)",
        color: "var(--color-primary)",
      }}
    >
      <Loader2
        size={28}
        style={{ animation: "wsSpin 750ms linear infinite" }}
        aria-hidden="true"
      />
      <p style={{ fontSize: "var(--text-sm)", color: "var(--color-text-secondary)" }}>
        Verifying your session...
      </p>
    </main>
  );
}

export function ProtectedRoute() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (status === "initializing") {
    return <AuthSplash />;
  }

  if (status !== "authenticated" || user?.role !== "admin") {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
}

export function GuestRoute() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);

  if (status === "initializing") {
    return <AuthSplash />;
  }

  if (status === "authenticated" && user?.role === "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
