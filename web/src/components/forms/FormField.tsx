import type { ReactNode } from "react";

import styles from "./FormControls.module.css";

export interface FormFieldProps {
  id: string;
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  required,
  helperText,
  error,
  children,
}: FormFieldProps) {
  return (
    <div className={styles.field}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
          {required && (
            <span className={styles.required} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className={styles.error}>
          {error}
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className={styles.helper}>
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
