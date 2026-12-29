import { ActivityIndicator, StyleSheet, View } from "react-native";

import { colors, spacing } from "../theme";
import { AppText } from "./AppText";

export interface LoadingIndicatorProps {
  message?: string;
  fullScreen?: boolean;
}

export function LoadingIndicator({
  message,
  fullScreen = false,
}: LoadingIndicatorProps) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={message ?? "Loading"}
      style={[styles.container, fullScreen ? styles.fullScreen : styles.inline]}
    >
      <ActivityIndicator size={fullScreen ? "large" : "small"} color={colors.teal} />
      {message ? (
        <AppText variant="bodySm" color="muted" style={styles.message}>
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  fullScreen: {
    flex: 1,
    backgroundColor: colors.canvas,
    padding: spacing["2xl"],
  },
  inline: {
    paddingVertical: spacing["2xl"],
  },
  message: {
    marginTop: spacing.md,
  },
});
