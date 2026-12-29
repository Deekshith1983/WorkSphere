import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "../../../components";
import { colors, radius, shadows, spacing } from "../../../theme";

export interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
}

/**
 * Full-area loading overlay rendered above screen content using zIndex/elevation.
 */
export function LoadingOverlay({
  visible,
  message = "Loading...",
}: LoadingOverlayProps) {
  if (!visible) return null;

  return (
    <View style={styles.backdrop} pointerEvents="auto">
      <View style={styles.box}>
        <ActivityIndicator size="large" color={colors.teal} />
        <AppText variant="bodySm" weight="600" color="ink">
          {message}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    elevation: 50,
    backgroundColor: "rgba(246, 245, 241, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  box: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing["2xl"],
    paddingVertical: spacing.xl,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    gap: spacing.md,
    ...shadows.card,
  },
});
