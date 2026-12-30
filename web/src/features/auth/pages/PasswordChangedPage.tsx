import { ArrowRight, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "../../../components/ui/Button";
import { AuthLayout } from "../components/AuthLayout";
import heroStyles from "../components/AuthLayout.module.css";
import styles from "./AuthPages.module.css";

export function PasswordChangedPage() {
  const navigate = useNavigate();

  return (
    <AuthLayout
      backToLogin
      hero={
        <div>
          <span className={heroStyles.heroBadge}>
            <ShieldCheck size={22} />
          </span>
          <h2 className={heroStyles.heroTitle}>All set</h2>
          <p className={heroStyles.heroSubtitle}>
            Your admin credentials are updated and ready for your next sign-in.
          </p>
        </div>
      }
    >
      <span className={styles.iconBox}>
        <ShieldCheck size={24} />
      </span>
      <h1 className={styles.heading}>Password changed</h1>
      <p className={styles.subheading}>
        Your password has been updated. Sign in with your new credentials to
        open the operations console.
      </p>
      <Button
        size="lg"
        fullWidth
        rightIcon={<ArrowRight size={16} />}
        onClick={() => navigate("/login", { replace: true })}
      >
        Continue to Sign In
      </Button>
    </AuthLayout>
  );
}
