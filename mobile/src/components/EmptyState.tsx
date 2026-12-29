import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius, sizes, spacing } from "../theme";
import { AppButton } from "./AppButton";
import { AppText } from "./AppText";

export interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  actionTitle?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = "folder-open-outline",
  title,
  message,
  actionTitle,
  onAction,
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={sizes.iconLg + 4} color={colors.teal} />
      </View>
      <AppText variant="title" color="text" align="center">
        {title}
      </AppText>
      {message ? (
        <AppText variant="bodySm" color="muted" align="center" style={styles.message}>
          {message}
        </AppText>
      ) : null}
      {actionTitle && onAction ? (
        <View style={styles.action}>
          <AppButton
            title={actionTitle}
            onPress={onAction}
            variant="outline"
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
    backgroundColor: colors.mint,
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
