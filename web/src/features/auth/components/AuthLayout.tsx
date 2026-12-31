import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import styles from "./AuthLayout.module.css";

export interface AuthLayoutProps {
  hero: ReactNode;
  children: ReactNode;
  backToLogin?: boolean;
}

export function AuthLayout({ hero, children, backToLogin }: AuthLayoutProps) {
  return (
    <div className={styles.page}>
      <aside className={styles.hero} aria-hidden="true">
        <div className={styles.heroContent}>{hero}</div>
        <p className={styles.heroFooter}>WorkSphere Admin Console · v1.0</p>
      </aside>

      <main className={styles.main}>
        <header className={styles.topBar}>
          {backToLogin && (
            <Link to="/login" className={styles.backLink}>
              <ArrowLeft size={16} />
              <span>Back to Sign In</span>
            </Link>
          )}
          <div className={styles.brand}>
            <img
              src="/worksphere-logo.png"
              alt="WorkSphere"
              className={styles.brandMarkImg}
            />
            <div>
              <div className={styles.brandName}>WorkSphere</div>
              <div className={styles.brandSub}>Operations Console</div>
            </div>
          </div>
        </header>

        <div className={styles.center}>
          <section className={styles.card}>{children}</section>
        </div>
      </main>
    </div>
  );
}
