import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, Circle, Lock } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";

import { Alert } from "../../../components/feedback/Feedback";
import { PasswordInput } from "../../../components/forms/FormControls";
import { Button } from "../../../components/ui/Button";
import { isApiError } from "../../../services/apiError";
import { AuthLayout } from "../components/AuthLayout";
import heroStyles from "../components/AuthLayout.module.css";
import {
  resetPasswordFormSchema,
  type ResetPasswordFormValues,
} from "../schemas/auth.schemas";
import { authService } from "../services/authService";
import styles from "./AuthPages.module.css";

const RULES = [
  { label: "At least 8 characters long", test: (v: string) => v.length >= 8 },
  { label: "One uppercase letter (A-Z)", test: (v: string) => /[A-Z]/.test(v) },
  { label: "One lowercase letter (a-z)", test: (v: string) => /[a-z]/.test(v) },
  { label: "One number (0-9)", test: (v: string) => /\d/.test(v) },
  {
    label: "One special character (!@#$...)",
    test: (v: string) => /[^A-Za-z0-9]/.test(v),
  },
];

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token")?.trim() ?? "";

  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const passwordValue = useWatch({ control, name: "newPassword" }) ?? "";

  const onSubmit = async (values: ResetPasswordFormValues) => {
    if (!resetToken) {
      setServerError(
        "Reset token is missing or invalid. Please request a new reset link."
      );
      return;
    }

    setSubmitting(true);
    setServerError(null);
    try {
      await authService.resetPassword(resetToken, values.newPassword);
      navigate("/password-changed", { replace: true });
    } catch (err) {
      setServerError(
        isApiError(err)
          ? err.message
          : "Unable to reset password. The link may have expired."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      backToLogin
      hero={
        <div>
          <span className={heroStyles.heroBadge}>
            <Lock size={22} />
          </span>
          <h2 className={heroStyles.heroTitle}>Set a strong password</h2>
          <p className={heroStyles.heroSubtitle}>
            Choose a unique password to protect your WorkSphere operations
            console.
          </p>
        </div>
      }
    >
      <h1 className={styles.heading}>Change password</h1>
      <p className={styles.subheading}>
        Create a new password for your admin account.
      </p>

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        {!resetToken && (
          <Alert tone="warning">
            No reset token found in this link. Open the link from your email or
            request a new one.
          </Alert>
        )}
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <PasswordInput
          label="New password"
          placeholder="Enter new password"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          {...register("newPassword", { onChange: () => setServerError(null) })}
        />

        <PasswordInput
          label="Confirm new password"
          placeholder="Re-enter new password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <ul className={styles.rules} aria-label="Password requirements">
          {RULES.map((rule) => {
            const met = rule.test(passwordValue);
            return (
              <li
                key={rule.label}
                className={`${styles.ruleItem} ${met ? styles.ruleMet : ""}`}
              >
                {met ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                <span>{rule.label}</span>
              </li>
            );
          })}
        </ul>

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={submitting}
          disabled={!resetToken}
          rightIcon={<ArrowRight size={16} />}
        >
          Update password
        </Button>
      </form>
    </AuthLayout>
  );
}
