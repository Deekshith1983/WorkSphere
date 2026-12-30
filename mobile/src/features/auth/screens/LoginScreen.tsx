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
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { AppButton, AppInput, AppText } from "../../../components";
import type { AuthStackParamList } from "../../../navigation/navigationTypes";
import { useAuthStore } from "../../../store/authStore";
import { colors, radius, sizes, spacing } from "../../../theme";
import { WorkSphereLogoMark } from "../components/WorkSphereLogoMark";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const isSubmitting = useAuthStore((s) => s.isSubmitting);
  const authError = useAuthStore((s) => s.error);
  const login = useAuthStore((s) => s.login);
  const clearError = useAuthStore((s) => s.clearError);

  const validate = (): boolean => {
    const nextErrors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = "Work email is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Password is required.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSignIn = async () => {
    clearError();
    if (!validate()) return;
    await login(email, password);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Brand Header */}
            <View style={styles.brandSection}>
              <WorkSphereLogoMark variant="dark" size="md" />
              <View style={styles.wordmarkRow}>
                <AppText style={styles.wordBold}>Work</AppText>
                <AppText style={styles.wordRegular}>Sphere</AppText>
              </View>
              <AppText variant="body" color="muted" style={styles.subtitle}>
                Every task. In motion. Sign in to your shift.
              </AppText>
            </View>

            {/* Form */}
            <View style={styles.form}>
              <AppInput
                label="Work email"
                placeholder="name@worksphere.io"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                  if (authError) clearError();
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                error={fieldErrors.email}
                leftIcon={
                  <Ionicons
                    name="mail-outline"
                    size={sizes.iconMd}
                    color={colors.muted}
                  />
                }
              />

              <AppInput
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      password: undefined,
                    }));
                  }
                  if (authError) clearError();
                }}
                isPassword
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={() => {
                  void handleSignIn();
                }}
                error={fieldErrors.password}
                leftIcon={
                  <Ionicons
                    name="lock-closed-outline"
                    size={sizes.iconMd}
                    color={colors.muted}
                  />
                }
              />

              <Pressable
                onPress={() => {
                  clearError();
                  navigation.navigate("ForgotPassword");
                }}
                hitSlop={8}
                style={styles.forgotLink}
                accessibilityRole="button"
                accessibilityLabel="Forgot password"
              >
                <AppText variant="bodySm" weight="600" color="teal">
                  Forgot password?
                </AppText>
              </Pressable>

              {/* Inline error callout matching style-referance/login */}
              {authError ? (
                <View style={styles.errorBox} accessibilityRole="alert">
                  <Ionicons
                    name={
                      authError.code === "DEVICE_MISMATCH"
                        ? "phone-portrait-outline"
                        : "alert-circle-outline"
                    }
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
            </View>

            {/* Footer CTA */}
            <View style={styles.footer}>
              <AppButton
                title="Sign in"
                variant="secondary"
                loading={isSubmitting}
                disabled={isSubmitting}
                onPress={() => {
                  void handleSignIn();
                }}
                rightIcon={
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color={colors.onInk}
                  />
                }
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  flex: {
    flex: 1,
  },
  topBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 170,
    overflow: "hidden",
    backgroundColor: "#EFECE4",
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  routeLinePrimary: {
    position: "absolute",
    width: 320,
    height: 3,
    backgroundColor: "rgba(19, 35, 63, 0.22)",
    top: 78,
    left: -30,
    transform: [{ rotate: "-14deg" }],
  },
  routeLineSecondary: {
    position: "absolute",
    width: 260,
    height: 3,
    backgroundColor: "rgba(220, 74, 45, 0.35)",
    top: 108,
    right: -40,
    transform: [{ rotate: "16deg" }],
  },
  routeNode: {
    position: "absolute",
    top: 58,
    right: 68,
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: "#DC4A2D",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FBE5DF",
  },
  safe: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: 106,
    paddingBottom: spacing["2xl"],
    justifyContent: "space-between",
  },
  brandSection: {
    alignItems: "center",
    marginBottom: spacing["2xl"],
  },
  wordmarkRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: spacing.xs,
  },
  wordBold: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    color: colors.ink,
    letterSpacing: -0.7,
  },
  wordRegular: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "400",
    color: colors.ink,
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: spacing.xs + 2,
    textAlign: "center",
  },
  form: {
    gap: spacing.lg,
  },
  forgotLink: {
    alignSelf: "flex-end",
    marginTop: -spacing.sm,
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
    marginTop: spacing["3xl"],
    gap: spacing.md,
  },
  deviceNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs + 2,
  },
});
