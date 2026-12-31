import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import { KeyRound, LogOut, Pencil, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { ConfirmDialog } from "../../../components/feedback/Modal";
import { PasswordInput, TextInput } from "../../../components/forms/FormControls";
import { PageHeader } from "../../../components/navigation/PageHeader";
import { Avatar } from "../../../components/ui/Avatar";
import { Button } from "../../../components/ui/Button";
import { apiClient } from "../../../services/apiClient";
import { normalizeApiError } from "../../../services/apiError";
import type { ApiSuccessResponse } from "../../../types/api";
import { useAuthStore } from "../../auth/store/authStore";
import type { AuthUser } from "../../auth/types/auth.types";
import styles from "./SettingsPage.module.css";

const profileFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(120, "Name must be at most 120 characters."),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^\d{10}$/.test(v),
      "Phone number must be exactly 10 digits."
    ),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

const changePasswordFormSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required."),
    new_password: z
      .string()
      .min(8, "Password must be at least 8 characters long.")
      .max(128, "Password is too long.")
      .refine((v) => /[A-Z]/.test(v), "Include at least one uppercase letter.")
      .refine((v) => /[a-z]/.test(v), "Include at least one lowercase letter.")
      .refine((v) => /\d/.test(v), "Include at least one number.")
      .refine(
        (v) => /[^A-Za-z0-9]/.test(v),
        "Include at least one special character."
      ),
    confirm_password: z.string().min(1, "Please confirm your new password."),
  })
  .refine((d) => d.current_password !== d.new_password, {
    path: ["new_password"],
    message: "New password must be different from your current password.",
  })
  .refine((d) => d.new_password === d.confirm_password, {
    path: ["confirm_password"],
    message: "Passwords do not match.",
  });

type ChangePasswordValues = z.infer<typeof changePasswordFormSchema>;

export function SettingsPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const logout = useAuthStore((s) => s.logout);

  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name ?? "",
      phone: user?.phone ?? "",
    },
  });

  const handleStartEdit = () => {
    profileForm.reset({
      name: user?.name ?? "",
      phone: user?.phone ?? "",
    });
    setEditingProfile(true);
  };

  const onSubmitProfile = async (values: ProfileFormValues) => {
    setSavingProfile(true);
    try {
      const res = await apiClient.put<ApiSuccessResponse<AuthUser>>(
        "/auth/me",
        {
          name: values.name.trim(),
          phone: values.phone.trim() === "" ? null : values.phone.trim(),
        }
      );
      updateUser(res.data.data);
      setEditingProfile(false);
      toast.success("Profile updated successfully.");
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setSavingProfile(false);
    }
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const onSubmitPassword = async (values: ChangePasswordValues) => {
    setChangingPassword(true);
    try {
      await apiClient.post("/auth/change-password", {
        current_password: values.current_password,
        new_password: values.new_password,
      });
      toast.success("Password updated successfully.");
      reset();
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setChangingPassword(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
      setLogoutOpen(false);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Settings"
        description="Manage your Admin account and password"
        actions={
          <Button
            variant="destructive"
            size="sm"
            leftIcon={<LogOut size={15} />}
            onClick={() => setLogoutOpen(true)}
          >
            Log out
          </Button>
        }
      />

      <div className={styles.grid}>
        {/* Admin Profile */}
        <section className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h2 className={styles.cardTitle}>Admin Profile</h2>
                <p className={styles.cardSub}>
                  Authenticated account details from WorkSphere
                </p>
              </div>
              {!editingProfile ? (
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Pencil size={14} />}
                  onClick={handleStartEdit}
                >
                  Edit profile
                </Button>
              ) : (
                <ShieldCheck size={20} color="#0f766e" aria-hidden="true" />
              )}
            </div>

            <div className={styles.profileHeader}>
              <Avatar name={user?.name ?? "Admin"} size="lg" />
              <div>
                <div className={styles.profileName}>{user?.name ?? "—"}</div>
                <div className={styles.profileEmail}>{user?.email ?? "—"}</div>
              </div>
            </div>

            {editingProfile ? (
              <form
                className={styles.form}
                onSubmit={profileForm.handleSubmit(onSubmitProfile)}
                noValidate
              >
                <TextInput
                  {...profileForm.register("name")}
                  label="Full name"
                  required
                  error={profileForm.formState.errors.name?.message}
                />
                <TextInput
                  {...profileForm.register("phone")}
                  label="Phone number"
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  error={profileForm.formState.errors.phone?.message}
                />
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "8px",
                  }}
                >
                  <Button
                    type="button"
                    variant="outline"
                    disabled={savingProfile}
                    onClick={() => setEditingProfile(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={savingProfile}
                  >
                    Save changes
                  </Button>
                </div>
              </form>
            ) : (
              <div className={styles.infoGrid}>
                <div>
                  <div className={styles.infoLabel}>Role</div>
                  <div className={styles.infoValue}>
                    {user?.role === "admin"
                      ? "Administrator"
                      : user?.role ?? "—"}
                  </div>
                </div>
                <div>
                  <div className={styles.infoLabel}>Account Status</div>
                  <div className={styles.infoValue}>
                    {user?.is_active ? "Active" : "Inactive"}
                  </div>
                </div>
                <div>
                  <div className={styles.infoLabel}>Phone</div>
                  <div className={styles.infoValue}>{user?.phone || "—"}</div>
                </div>
                <div>
                  <div className={styles.infoLabel}>Designation</div>
                  <div className={styles.infoValue}>
                    {user?.designation || "Administrator"}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Change Password */}
          <section className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h2 className={styles.cardTitle}>Change Password</h2>
                <p className={styles.cardSub}>
                  Use a strong password with at least 8 characters, uppercase,
                  lowercase, a number, and a special character.
                </p>
              </div>
              <KeyRound size={20} color="#10203a" aria-hidden="true" />
            </div>

            <form
              className={styles.form}
              onSubmit={handleSubmit(onSubmitPassword)}
              noValidate
            >
              <PasswordInput
                {...register("current_password")}
                label="Current password"
                required
                autoComplete="current-password"
                error={errors.current_password?.message}
              />
              <PasswordInput
                {...register("new_password")}
                label="New password"
                required
                autoComplete="new-password"
                error={errors.new_password?.message}
              />
              <PasswordInput
                {...register("confirm_password")}
                label="Confirm new password"
                required
                autoComplete="new-password"
                error={errors.confirm_password?.message}
              />
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Button
                  type="submit"
                  variant="primary"
                  loading={changingPassword}
                >
                  Update password
                </Button>
              </div>
            </form>
          </section>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => {
          if (!loggingOut) setLogoutOpen(false);
        }}
        onConfirm={() => void handleConfirmLogout()}
        title="Log out of WorkSphere?"
        description="You will be signed out of the Admin Console and redirected to the login screen."
        confirmLabel="Log out"
        destructive
        loading={loggingOut}
      />
    </div>
  );
}
