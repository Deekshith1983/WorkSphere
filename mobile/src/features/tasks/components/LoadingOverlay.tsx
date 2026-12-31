import { StyleSheet, View } from "react-native";

import { Skeleton, SkeletonCard } from "../../../components/Skeleton";
import { colors, radius, spacing } from "../../../theme";

export interface LoadingOverlayProps {
  visible: boolean;
  /** Retained for backwards compatibility across existing screens. */
  message?: string;
  /** Optional skeleton layout shape matching the underlying screen. */
  variant?: "list" | "detail";
}

/**
 * Full-container skeleton loader replacing spinner overlays across tabs and stacks.
 */
export function LoadingOverlay({
  visible,
  variant = "list",
}: LoadingOverlayProps) {
  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="auto">
      {variant === "detail" ? (
        <View style={styles.stack}>
          <SkeletonCard lines={3} />
          <View style={styles.block}>
            <Skeleton width="42%" height={14} />
            <Skeleton width="100%" height={12} />
            <Skeleton width="88%" height={12} />
            <Skeleton width="66%" height={12} />
          </View>
          <View style={styles.row}>
            <Skeleton width={96} height={96} borderRadius={radius.button} />
            <Skeleton width={96} height={96} borderRadius={radius.button} />
            <Skeleton width={96} height={96} borderRadius={radius.button} />
          </View>
        </View>
      ) : (
        <View style={styles.stack}>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={1} />
          <SkeletonCard lines={2} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.canvas,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    zIndex: 50,
    overflow: "hidden",
  },
  stack: {
    gap: spacing.md,
  },
  block: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
});
