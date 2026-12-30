import { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { AppButton, AppText } from "../../../components";
import type { AuthStackParamList } from "../../../navigation/navigationTypes";
import { authService } from "../../../services/authService";
import { colors, radius, sizes, spacing } from "../../../theme";
import { mapAuthError } from "../../../utils/authErrorMessages";

type Props = NativeStackScreenProps<AuthStackParamList, "ResetLinkSent">;

export function ResetLinkSentScreen({ navigation, route }: Props) {
  const { email } = route.params;
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    setResending(true);
    try {
      await authService.forgotPassword(email);
      Alert.alert(
        "Email resent",
        `A new password reset link has been sent to ${email}.`
      );
    } catch (err) {
      Alert.alert("Could not resend", mapAuthError(err).message);
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.navigate("Login")}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Back to sign in"
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={sizes.iconMd} color={colors.ink} />
        </Pressable>
        <AppText variant="bodySm" color="muted" weight="500">
          Email sent
        </AppText>
        <View style={styles.spacer} />
      </View>

      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <Ionicons name="mail-open-outline" size={32} color={colors.teal} />
        </View>

        <AppText variant="h1" color="ink" align="center">
          Check your email
        </AppText>

        <AppText
          variant="body"
          color="muted"
          align="center"
          style={styles.subtitle}
        >
          We sent a password reset link to{" "} 
          <AppText variant="body" weight="700" color="ink">
            {email}
          </AppText>
          .
        </AppText>

        <View style={styles.actions}>
          <AppButton
            title="Resend email"
            variant="outline"
            loading={resending}
            disabled={resending}
            onPress={() => {
              void handleResend();
            }}
          />

          <AppButton
            title="Back to Sign in"
            variant="secondary"
            onPress={() => navigation.navigate("Login")}
            rightIcon={
              <Ionicons name="arrow-forward" size={18} color={colors.onInk} />
            }
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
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
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing["3xl"],
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: radius.full,
    backgroundColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xl,
  },
  subtitle: {
    marginTop: spacing.sm,
    maxWidth: 320,
    lineHeight: 22,
  },
  actions: {
    width: "100%",
    marginTop: spacing["2xl"],
    gap: spacing.md,
  },
});
