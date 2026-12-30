import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, KeyRound, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import { Alert } from "../../../components/feedback/Feedback";
import { TextInput } from "../../../components/forms/FormControls";
import { Button } from "../../../components/ui/Button";
import { isApiError } from "../../../services/apiError";
import { AuthLayout } from "../components/AuthLayout";
import heroStyles from "../components/AuthLayout.module.css";
import {
  forgotPasswordFormSchema,
  type ForgotPasswordFormValues,
} from "../schemas/auth.schemas";
import { authService } from "../services/authService";
import styles from "./AuthPages.module.css";

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setSubmitting(true);
    setServerError(null);
    try {
      await authService.forgotPassword(values.email);
      navigate("/reset-sent", {
        state: { email: values.email },
        replace: true,
      });
    } catch (err) {
      setServerError(
        isApiError(err)
          ? err.message
          : "Unable to send the reset link right now. Please try again."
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
            <KeyRound size={22} />
          </span>
          <h2 className={heroStyles.heroTitle}>Account recovery</h2>
          <p className={heroStyles.heroSubtitle}>
            We&apos;ll verify your admin email and send a secure one-time link to
            reset your password.
          </p>
        </div>
      }
    >
      <h1 className={styles.heading}>Forgot password?</h1>
      <p className={styles.subheading}>
        Enter the work email linked to your admin account and we&apos;ll send a
        reset link.
      </p>

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <TextInput
          label="Work email"
          type="email"
          placeholder="admin@worksphere.io"
          autoComplete="email"
          leftIcon={<Mail size={16} />}
          error={errors.email?.message}
          {...register("email", { onChange: () => setServerError(null) })}
        />

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={submitting}
          rightIcon={<ArrowRight size={16} />}
        >
          Send reset link
        </Button>
      </form>
    </AuthLayout>
  );
}
