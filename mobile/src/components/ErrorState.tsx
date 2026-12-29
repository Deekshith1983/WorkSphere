import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius, sizes, spacing } from "../theme";
import { AppButton } from "./AppButton";
import { AppText } from "./AppText";

export interface ErrorStateProps {
  title?: string;
  message: string;
  retryTitle?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  retryTitle = "Try again",
  onRetry,
}: ErrorStateProps) {
  return (
    <View accessibilityRole="alert" style={styles.container}>
      <View style={styles.iconCircle}>
        <Ionicons
          name="alert-circle-outline"
          size={sizes.iconLg + 4}
          color={colors.danger}
        />
      </View>
      <AppText variant="title" color="text" align="center">
        {title}
      </AppText>
      <AppText variant="bodySm" color="muted" align="center" style={styles.message}>
        {message}
      </AppText>
      {onRetry ? (
        <View style={styles.action}>
          <AppButton
            title={retryTitle}
            onPress={onRetry}
            variant="secondary"
            size="sm"
            fullWidth={false}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing["2xl"],
    paddingVertical: spacing["3xl"],
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  message: {
    marginTop: spacing.xs + 2,
    maxWidth: 280,
  },
  action: {
    marginTop: spacing.xl,
  },
});
