import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { AppButton, AppCard, AppInput, AppText } from "../../../components";
import { useAuthStore } from "../../../store/authStore";
import { colors, radius, spacing } from "../../../theme";

function RuleRow({ met, label }: { met: boolean; label: string }) {
  return (
    <View style={styles.ruleRow}>
      <Ionicons
        name={met ? "checkmark-circle" : "ellipse-outline"}
        size={18}
        color={met ? colors.success : colors.muted}
      />
      <AppText
        variant="bodySm"
        color={met ? "text" : "muted"}
      >
        {label}
      </AppText>
    </View>
  );
}

/**
 * First-login forced password update screen.
 * Displays ONLY New Password and Confirm New Password — no Current Password field.
 */
export function ChangePasswordScreen() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const user = useAuthStore((s) => s.user);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);
  const authError = useAuthStore((s) => s.error);
  const changeTemporaryPassword = useAuthStore((s) => s.changeTemporaryPassword);
  const logout = useAuthStore((s) => s.logout);
  const clearError = useAuthStore((s) => s.clearError);

  const rules = useMemo(
    () => ({
      minLength: newPassword.length >= 8,
      hasNumberOrSymbol: /[\d\W_]/.test(newPassword),
      matches:
        confirmPassword.length > 0 && newPassword === confirmPassword,
    }),
    [newPassword, confirmPassword]
  );

  const newPasswordError =
    submittedOnce && !rules.minLength
      ? "Password must be at least 8 characters long."
      : submittedOnce && !rules.hasNumberOrSymbol
        ? "Include at least one number or symbol."
        : undefined;

  const confirmError =
    (submittedOnce || confirmPassword.length > 0) &&
    confirmPassword.length > 0 &&
    newPassword !== confirmPassword
      ? "Passwords do not match."
      : submittedOnce && !confirmPassword
        ? "Please confirm your new password."
        : undefined;

  const canSubmit =
    rules.minLength && rules.hasNumberOrSymbol && rules.matches && !isSubmitting;

  const handleSubmit = async () => {
    setSubmittedOnce(true);
    clearError();
    if (!rules.minLength || !rules.hasNumberOrSymbol || !rules.matches) {
      return;
    }
    await changeTemporaryPassword(newPassword);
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
            <AppText variant="bodySm" color="teal" weight="600">
              Account security
            </AppText>
            <AppText variant="h1" color="ink">
              Change Password
            </AppText>
            <AppText variant="bodySm" color="muted" style={styles.subtitle}>
              {user?.name
                ? `Welcome, ${user.name}. `
                : ""}
              Replace your temporary password before continuing to WorkSphere.
            </AppText>
          </View>

          {/* Two-field form (NO Current Password field) */}
          <AppCard variant="elevated" padding="lg" style={styles.formCard}>
            <AppInput
              label="New password"
              placeholder="Enter new password"
              value={newPassword}
              onChangeText={(value) => {
                setNewPassword(value);
                if (authError) clearError();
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
                if (authError) clearError();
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

          {/* Password Rules Card */}
          <AppCard variant="elevated" padding="lg" style={styles.rulesCard}>
            <AppText variant="title" color="ink" style={styles.rulesTitle}>
              Password rules
            </AppText>
            <RuleRow met={rules.minLength} label="At least 8 characters long" />
            <RuleRow
              met={rules.hasNumberOrSymbol}
              label="Includes a number or symbol"
            />
            <RuleRow met={rules.matches} label="Passwords match" />
          </AppCard>

          {/* Backend error feedback */}
          {authError ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons
                name="alert-circle-outline"
                size={20}
                color={colors.danger}
                style={styles.errorIcon}
              />
              <View style={styles.errorContent}>
                <AppText variant="bodySm" weight="700" color="danger">
                  {authError.title}
                </AppText>
                <AppText variant="bodySm" style={styles.errorMessage}>
                  {authError.message}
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
          <AppButton
            title="Sign out"
            variant="ghost"
            size="sm"
            disabled={isSubmitting}
            onPress={() => {
              void logout();
            }}
          />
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
    paddingTop: spacing.xl,
    paddingBottom: spacing["2xl"],
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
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
