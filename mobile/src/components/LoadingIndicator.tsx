import { StyleSheet, View } from "react-native";

import { colors, spacing } from "../theme";
import { Skeleton, SkeletonCard } from "./Skeleton";

export interface LoadingIndicatorProps {
  message?: string;
  fullScreen?: boolean;
}

export function LoadingIndicator({
  fullScreen = false,
}: LoadingIndicatorProps) {
  return (
    <View style={[styles.container, fullScreen ? styles.fullScreen : undefined]}>
      {fullScreen ? (
        <View style={styles.stack}>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={1} />
        </View>
      ) : (
        <View style={styles.inline}>
          <Skeleton width="65%" height={12} />
          <Skeleton width="42%" height={12} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.md,
  },
  fullScreen: {
    flex: 1,
    backgroundColor: colors.canvas,
    paddingHorizontal: spacing.lg,
  },
  stack: {
    gap: spacing.md,
  },
  inline: {
    gap: spacing.xs + 2,
  },
});
