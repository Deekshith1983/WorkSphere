import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Eye, EyeOff, Search, X } from "lucide-react";

import styles from "./FormControls.module.css";
import { FormField } from "./FormField";

interface BaseFieldMeta {
  label?: string;
  helperText?: string;
  error?: string;
}

export interface TextInputProps
  extends InputHTMLAttributes<HTMLInputElement>,
    BaseFieldMeta {
  leftIcon?: ReactNode;
  rightAdornment?: ReactNode;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput(
    { id, label, required, helperText, error, leftIcon, rightAdornment, className, ...rest },
    ref
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const describedBy = error
      ? `${fieldId}-error`
      : helperText
        ? `${fieldId}-helper`
        : undefined;

    return (
      <FormField
        id={fieldId}
        label={label}
        required={required}
        helperText={helperText}
        error={error}
      >
        <div className={styles.controlWrap}>
          {leftIcon && <span className={styles.leftIcon}>{leftIcon}</span>}
          <input
            ref={ref}
            id={fieldId}
            required={required}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={[
              styles.input,
              error ? styles.invalid : "",
              leftIcon ? styles.withLeftIcon : "",
              rightAdornment ? styles.withRightAdornment : "",
              className ?? "",
            ]
              .filter(Boolean)
              .join(" ")}
            {...rest}
          />
          {rightAdornment && (
            <span className={styles.rightAdornment}>{rightAdornment}</span>
          )}
        </div>
      </FormField>
    );
  }
);

export type PasswordInputProps = Omit<TextInputProps, "type" | "rightAdornment">;

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(props, ref) {
    const [visible, setVisible] = useState(false);

    return (
      <TextInput
        ref={ref}
        {...props}
        type={visible ? "text" : "password"}
        rightAdornment={
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        }
      />
    );
  }
);

export interface SearchInputProps
  extends Omit<TextInputProps, "type" | "leftIcon" | "rightAdornment"> {
  onClear?: () => void;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput({ value, onClear, placeholder = "Search...", ...rest }, ref) {
    const hasValue = typeof value === "string" && value.length > 0;

    return (
      <TextInput
        ref={ref}
        type="search"
        value={value}
        placeholder={placeholder}
        leftIcon={<Search size={16} aria-hidden="true" />}
        rightAdornment={
          hasValue && onClear ? (
            <button
              type="button"
              className={styles.iconBtn}
              onClick={onClear}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          ) : undefined
        }
        {...rest}
      />
    );
  }
);

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>,
    BaseFieldMeta {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    { id, label, required, helperText, error, className, ...rest },
    ref
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;

    return (
      <FormField
        id={fieldId}
        label={label}
        required={required}
        helperText={helperText}
        error={error}
      >
        <textarea
          ref={ref}
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          className={[
            styles.textarea,
            error ? styles.invalid : "",
            className ?? "",
          ]
            .filter(Boolean)
            .join(" ")}
          {...rest}
        />
      </FormField>
    );
  }
);

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends SelectHTMLAttributes<HTMLSelectElement>,
    BaseFieldMeta {
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { id, label, required, helperText, error, options, placeholder, className, ...rest },
  ref
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FormField
      id={fieldId}
      label={label}
      required={required}
      helperText={helperText}
      error={error}
    >
      <select
        ref={ref}
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        className={[styles.select, error ? styles.invalid : "", className ?? ""]
          .filter(Boolean)
          .join(" ")}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
    </FormField>
  );
});

export type DatePickerProps = Omit<TextInputProps, "type" | "leftIcon" | "rightAdornment">;

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  function DatePicker(props, ref) {
    return <TextInput ref={ref} type="date" {...props} />;
  }
);

export interface DateRangePickerProps {
  label?: string;
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  error?: string;
}

export function DateRangePicker({
  label,
  from,
  to,
  onFromChange,
  onToChange,
  error,
}: DateRangePickerProps) {
  const id = useId();
  return (
    <FormField id={`${id}-from`} label={label} error={error}>
      <div className={styles.dateRange}>
        <input
          id={`${id}-from`}
          type="date"
          value={from}
          max={to || undefined}
          onChange={(e) => onFromChange(e.target.value)}
          aria-label="Start date"
          className={`${styles.input} ${error ? styles.invalid : ""}`}
        />
        <span className={styles.dateRangeSep}>to</span>
        <input
          id={`${id}-to`}
          type="date"
          value={to}
          min={from || undefined}
          onChange={(e) => onToChange(e.target.value)}
          aria-label="End date"
          className={`${styles.input} ${error ? styles.invalid : ""}`}
        />
      </div>
    </FormField>
  );
}

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox({ label, disabled, ...rest }, ref) {
    return (
      <label
        className={`${styles.choiceRow} ${disabled ? styles.choiceDisabled : ""}`}
      >
        <input
          ref={ref}
          type="checkbox"
          disabled={disabled}
          className={styles.nativeChoice}
          {...rest}
        />
        <span>{label}</span>
      </label>
    );
  }
);

export interface RadioProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { label, disabled, ...rest },
  ref
) {
  return (
    <label
      className={`${styles.choiceRow} ${disabled ? styles.choiceDisabled : ""}`}
    >
      <input
        ref={ref}
        type="radio"
        disabled={disabled}
        className={styles.nativeChoice}
        {...rest}
      />
      <span>{label}</span>
    </label>
  );
});

export interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function Switch({ label, checked, onChange, disabled }: SwitchProps) {
  return (
    <label
      className={`${styles.choiceRow} ${disabled ? styles.choiceDisabled : ""}`}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`${styles.switchTrack} ${checked ? styles.switchChecked : ""}`}
      >
        <span className={styles.switchThumb} />
      </button>
      <span>{label}</span>
    </label>
  );
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <div className={styles.filterBar}>{children}</div>;
}
