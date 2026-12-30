import { useState } from "react";
import toast from "react-hot-toast";
import { ArrowRight, MailCheck } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { Button } from "../../../components/ui/Button";
import { isApiError } from "../../../services/apiError";
import { AuthLayout } from "../components/AuthLayout";
import heroStyles from "../components/AuthLayout.module.css";
import { authService } from "../services/authService";
import styles from "./AuthPages.module.css";

export function ResetLinkSentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = (location.state as { email?: string } | null)?.email ?? "";
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    if (!email) {
      navigate("/forgot-password");
      return;
    }
    setResending(true);
    try {
      await authService.forgotPassword(email);
      toast.success("A new reset link has been sent.");
    } catch (err) {
      toast.error(
        isApiError(err) ? err.message : "Unable to resend reset link."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      backToLogin
      hero={
        <div>
          <span className={heroStyles.heroBadge}>
            <MailCheck size={22} />
          </span>
          <h2 className={heroStyles.heroTitle}>Check your inbox</h2>
          <p className={heroStyles.heroSubtitle}>
            Use the one-time link in your email to set a new password.
          </p>
        </div>
      }
    >
      <span className={styles.iconBox}>
        <MailCheck size={24} />
      </span>
      <h1 className={styles.heading}>Reset link sent</h1>
      <p className={styles.subheading}>
        We sent a password reset link to{" "}
        <strong>{email || "your email address"}</strong>. The link expires in
        15 minutes.
      </p>

      <Button
        size="lg"
        fullWidth
        rightIcon={<ArrowRight size={16} />}
        onClick={() => navigate("/login")}
      >
        Back to Sign In
      </Button>

      <div className={styles.resendRow}>
        <span>Didn&apos;t receive it?</span>
        <button
          type="button"
          className={styles.linkBtn}
          disabled={resending}
          onClick={() => void handleResend()}
        >
          {resending ? "Sending..." : "Resend email"}
        </button>
      </div>
    </AuthLayout>
  );
}
