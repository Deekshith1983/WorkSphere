import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck2,
  Mail,
  Settings2,
  Users,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { Alert } from "../../../components/feedback/Feedback";
import { Checkbox, PasswordInput, TextInput } from "../../../components/forms/FormControls";
import { Button } from "../../../components/ui/Button";
import { AuthLayout } from "../components/AuthLayout";
import heroStyles from "../components/AuthLayout.module.css";
import { loginFormSchema, type LoginFormValues } from "../schemas/auth.schemas";
import { useAuthStore } from "../store/authStore";
import styles from "./AuthPages.module.css";

const FEATURES = [
  { icon: Users, title: "Team Directory", desc: "Manage employees & device bindings" },
  { icon: CalendarCheck2, title: "Site Attendance", desc: "GPS-verified daily check-ins" },
  { icon: BarChart3, title: "Live Analytics", desc: "Track completion & operations" },
  { icon: Settings2, title: "Issue Triage", desc: "Convert field reports into tasks" },
];

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((s) => s.login);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);
  const authError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const fromPath =
    (location.state as { from?: string } | null)?.from || "/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "", rememberMe: true },
  });

  const onSubmit = async (values: LoginFormValues) => {
    const ok = await login(values.email, values.password, values.rememberMe);
    if (ok) {
      navigate(fromPath === "/login" ? "/dashboard" : fromPath, {
        replace: true,
      });
    }
  };

  return (
    <AuthLayout
      hero={
        <div className={heroStyles.featureList}>
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className={heroStyles.featureItem}>
              <span className={heroStyles.featureIcon}>
                <Icon size={20} />
              </span>
              <div>
                <div className={heroStyles.featureTitle}>{title}</div>
                <div className={heroStyles.featureDesc}>{desc}</div>
              </div>
            </div>
          ))}
        </div>
      }
    >
      <h1 className={styles.heading}>Sign In</h1>
      <p className={styles.subheading}>Access your operations console</p>

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        {authError && (
          <Alert tone="error" title="Sign in failed">
            {authError}
          </Alert>
        )}

        <TextInput
          label="Work email"
          type="email"
          placeholder="admin@worksphere.io"
          autoComplete="email"
          leftIcon={<Mail size={16} />}
          error={errors.email?.message}
          {...register("email", { onChange: clearError })}
        />

        <PasswordInput
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password", { onChange: clearError })}
        />

        <div className={styles.rowBetween}>
          <Checkbox label="Keep me signed in" {...register("rememberMe")} />
          <Link to="/forgot-password" className={styles.link}>
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isSubmitting}
          rightIcon={<ArrowRight size={16} />}
        >
          Sign In
        </Button>
      </form>
    </AuthLayout>
  );
}
