import { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { AppButton, AppCard, AppInput, AppText } from "../../../components";
import type { AuthStackParamList } from "../../../navigation/navigationTypes";
import { authService } from "../../../services/authService";
import { useAuthStore } from "../../../store/authStore";
import { colors, radius, sizes, spacing } from "../../../theme";
import { mapAuthError } from "../../../utils/authErrorMessages";

function RuleRow({ met, label }: { met: boolean; label: string }) {
  return (
    <View style={styles.ruleRow}>
      <Ionicons
        name={met ? "checkmark-circle" : "ellipse-outline"}
        size={18}
        color={met ? colors.success : colors.muted}
      />
      <AppText variant="bodySm" color={met ? "text" : "muted"}>
        {label}
      </AppText>
    </View>
  );
}

/**
 * Dual-mode Change Password screen:
 * - First-login temporary password (status === "password_change_required"):
 *   shows ONLY New Password and Confirm New Password.
 * - Normal authenticated change (Profile -> Settings):
 *   shows Current Password, New Password, and Confirm New Password.
 */
export function ChangePasswordScreen() {
  const navigation = useNavigation();
  const route =
    useRoute<RouteProp<AuthStackParamList, "ChangePassword">>();
  const resetToken = route.params?.token;

  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const isSubmittingStore = useAuthStore((s) => s.isSubmitting);
  const authError = useAuthStore((s) => s.error);
  const changeTemporaryPassword = useAuthStore(
    (s) => s.changeTemporaryPassword
  );
  const logout = useAuthStore((s) => s.logout);
  const clearError = useAuthStore((s) => s.clearError);

  const isResetMode = Boolean(resetToken);
  const isForced =
    !isResetMode &&
    (status === "password_change_required" ||
      Boolean(user?.must_change_password));
  const hideCurrentField = isForced || isResetMode;

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [localSubmitting, setLocalSubmitting] = useState(false);
  const [localError, setLocalError] = useState<{
    title: string;
    message: string;
  } | null>(null);

  const isSubmitting = isForced ? isSubmittingStore : localSubmitting;
  const activeError = isForced ? authError : localError;

  const rules = useMemo(
    () => ({
      minLength: newPassword.length >= 8,
      hasUpper: /[A-Z]/.test(newPassword),
      hasLower: /[a-z]/.test(newPassword),
      hasNumber: /\d/.test(newPassword),
      hasSpecial: /[^A-Za-z0-9]/.test(newPassword),
      differentFromCurrent:
        hideCurrentField ||
        (currentPassword.length > 0 &&
          newPassword.length > 0 &&
          newPassword !== currentPassword),
      matches:
        confirmPassword.length > 0 && newPassword === confirmPassword,
    }),
    [currentPassword, newPassword, confirmPassword, hideCurrentField]
  );

  const allStrong =
    rules.minLength &&
    rules.hasUpper &&
    rules.hasLower &&
    rules.hasNumber &&
    rules.hasSpecial;

  const canSubmit =
    allStrong &&
    rules.matches &&
    (hideCurrentField || (currentPassword.length > 0 && rules.differentFromCurrent)) &&
    !isSubmitting;

  const currentError =
    submittedOnce && !hideCurrentField && !currentPassword
      ? "Current password is required."
      : undefined;

  const newPasswordError =
    submittedOnce && !allStrong
      ? "New password does not meet all security requirements."
      : submittedOnce && !hideCurrentField && newPassword === currentPassword
        ? "New password must be different from current password."
        : undefined;

  const confirmError =
    confirmPassword.length > 0 && newPassword !== confirmPassword
      ? "Passwords do not match."
      : submittedOnce && !confirmPassword
        ? "Please confirm your new password."
        : undefined;

  const handleSubmit = async () => {
    setSubmittedOnce(true);
    setLocalError(null);
    if (isForced) clearError();

    if (!canSubmit) return;

    if (isForced) {
      await changeTemporaryPassword(newPassword);
      return;
    }

    setLocalSubmitting(true);
    try {
      if (isResetMode && resetToken) {
        await authService.resetPassword(resetToken, newPassword);
        Alert.alert(
          "Password reset",
          "Your password has been updated. You can now sign in with your new password.",
          [
            {
              text: "Sign in",
              onPress: () => {
                navigation.navigate("Login" as never);
              },
            },
          ]
        );
        return;
      }

      await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      Alert.alert(
        "Password changed",
        "Your password has been updated. Please sign in with your new password.",
        [
          {
            text: "OK",
            onPress: () => {
              void logout();
            },
          },
        ]
      );
    } catch (err) {
      const mapped = mapAuthError(err);
      setLocalError({ title: mapped.title, message: mapped.message });
    } finally {
      setLocalSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            {!isForced ? (
              <Pressable
                onPress={() => navigation.goBack()}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={styles.backBtn}
              >
                <Ionicons
                  name="arrow-back"
                  size={sizes.iconMd}
                  color={colors.ink}
                />
              </Pressable>
            ) : null}

            <AppText variant="bodySm" color="teal" weight="600">
              Account security
            </AppText>
            <AppText variant="h1" color="ink">
              Change Password
            </AppText>
            <AppText variant="bodySm" color="muted" style={styles.subtitle}>
              {isResetMode
                ? "Create a strong new password for your WorkSphere account."
                : isForced
                  ? `${user?.name ? `Welcome, ${user.name}. ` : ""}Replace your temporary password before continuing to WorkSphere.`
                  : "Enter your current password and choose a strong new password."}
            </AppText>
          </View>

          {/* Form Card (2 fields on forced first login or email reset link, 3 fields otherwise) */}
          <AppCard variant="elevated" padding="lg" style={styles.formCard}>
            {!hideCurrentField ? (
              <AppInput
                label="Current password"
                placeholder="Enter current password"
                value={currentPassword}
                onChangeText={(value) => {
                  setCurrentPassword(value);
                  if (localError) setLocalError(null);
                }}
                isPassword
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                error={currentError}
              />
            ) : null}

            <AppInput
              label="New password"
              placeholder="Enter new password"
              value={newPassword}
              onChangeText={(value) => {
                setNewPassword(value);
                if (isForced && authError) clearError();
                if (!isForced && localError) setLocalError(null);
              }}
              isPassword
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="newPassword"
              error={newPasswordError}
            />

            <AppInput
              label="Confirm new password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                if (isForced && authError) clearError();
                if (!isForced && localError) setLocalError(null);
              }}
              isPassword
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={() => {
                void handleSubmit();
              }}
              error={confirmError}
            />
          </AppCard>

          {/* Strong Password Rules Card */}
          <AppCard variant="elevated" padding="lg" style={styles.rulesCard}>
            <AppText variant="title" color="ink" style={styles.rulesTitle}>
              Password rules
            </AppText>
            <RuleRow met={rules.minLength} label="At least 8 characters long" />
            <RuleRow met={rules.hasUpper} label="At least one uppercase letter (A–Z)" />
            <RuleRow met={rules.hasLower} label="At least one lowercase letter (a–z)" />
            <RuleRow met={rules.hasNumber} label="At least one number (0–9)" />
            <RuleRow
              met={rules.hasSpecial}
              label="At least one special character (!@#$...)"
            />
            {!hideCurrentField ? (
              <RuleRow
                met={rules.differentFromCurrent}
                label="Different from current password"
              />
            ) : null}
            <RuleRow met={rules.matches} label="Passwords match" />
          </AppCard>

          {/* Error feedback */}
          {activeError ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons
                name="alert-circle-outline"
                size={20}
                color={colors.danger}
                style={styles.errorIcon}
              />
              <View style={styles.errorContent}>
                <AppText variant="bodySm" weight="700" color="danger">
                  {activeError.title}
                </AppText>
                <AppText variant="bodySm" style={styles.errorMessage}>
                  {activeError.message}
                </AppText>
              </View>
            </View>
          ) : null}
        </ScrollView>

        {/* Sticky Bottom CTA */}
        <View style={styles.footer}>
          <AppButton
            title="Update password"
            variant="primary"
            loading={isSubmitting}
            disabled={!canSubmit}
            onPress={() => {
              void handleSubmit();
            }}
            leftIcon={
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={canSubmit ? colors.onTeal : colors.disabledText}
              />
            }
          />
          {isForced ? (
            <AppButton
              title="Sign out"
              variant="ghost"
              size="sm"
              disabled={isSubmitting}
              onPress={() => {
                void logout();
              }}
            />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing["2xl"],
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.button,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  subtitle: {
    marginTop: spacing.xs,
  },
  formCard: {
    gap: spacing.lg,
  },
  rulesCard: {
    gap: spacing.sm + 2,
  },
  rulesTitle: {
    marginBottom: spacing.xs,
  },
  ruleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: "#F5C2C0",
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
    borderRadius: radius.card,
    padding: spacing.md + 2,
    gap: spacing.sm + 2,
  },
  errorIcon: {
    marginTop: 1,
  },
  errorContent: {
    flex: 1,
    gap: 2,
  },
  errorMessage: {
    color: "#991B1B",
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.canvas,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: spacing.xs,
  },
});
