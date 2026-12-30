import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { AppButton, AppInput, AppText } from "../../../components";
import type { AuthStackParamList } from "../../../navigation/navigationTypes";
import { authService } from "../../../services/authService";
import { colors, radius, sizes, spacing } from "../../../theme";
import { mapAuthError } from "../../../utils/authErrorMessages";

type Props = NativeStackScreenProps<AuthStackParamList, "ForgotPassword">;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSend = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setFieldError("Work email is required.");
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setFieldError("Please enter a valid email address.");
      return;
    }

    setFieldError(undefined);
    setSubmitError(null);
    setSubmitting(true);

    try {
      await authService.forgotPassword(trimmed);
      navigation.replace("ResetLinkSent", { email: trimmed });
    } catch (err) {
      setSubmitError(mapAuthError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={sizes.iconMd} color={colors.ink} />
        </Pressable>
        <AppText variant="bodySm" color="muted" weight="500">
          Account recovery
        </AppText>
        <View style={styles.spacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.iconTile}>
            <Ionicons name="key-outline" size={28} color={colors.mint} />
          </View>

          <AppText variant="h1" color="ink" align="center">
            Forgot password?
          </AppText>
          <AppText
            variant="bodySm"
            color="muted"
            align="center"
            style={styles.subtitle}
          >
            Enter your work email
          </AppText>

          <View style={styles.form}>
            <AppInput
              label="Work email"
              placeholder="name@worksphere.io"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (fieldError) setFieldError(undefined);
                if (submitError) setSubmitError(null);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              returnKeyType="done"
              onSubmitEditing={() => {
                void handleSend();
              }}
              error={fieldError}
              leftIcon={
                <Ionicons
                  name="mail-outline"
                  size={sizes.iconMd}
                  color={colors.muted}
                />
              }
            />

            {submitError ? (
              <View style={styles.errorBox} accessibilityRole="alert">
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={colors.danger}
                />
                <AppText variant="bodySm" color="danger" style={styles.flex}>
                  {submitError}
                </AppText>
              </View>
            ) : null}

            <AppButton
              title="Send reset link"
              variant="secondary"
              loading={submitting}
              disabled={submitting}
              onPress={() => {
                void handleSend();
              }}
              rightIcon={
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={colors.onInk}
                />
              }
            />

            <AppButton
              title="Back to Sign in"
              variant="ghost"
              size="sm"
              onPress={() => navigation.navigate("Login")}
            />
          </View>
        </ScrollView>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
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
  },
  spacer: {
    width: 40,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing["3xl"],
    alignItems: "center",
  },
  iconTile: {
    width: 60,
    height: 60,
    borderRadius: radius.card,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xl,
  },
  subtitle: {
    marginTop: spacing.xs + 2,
    maxWidth: 300,
    lineHeight: 20,
  },
  form: {
    width: "100%",
    marginTop: spacing["2xl"],
    gap: spacing.lg,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.button,
    padding: spacing.md,
  },
});
