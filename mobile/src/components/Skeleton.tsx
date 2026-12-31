import { useEffect, useRef } from "react";
import {
  Animated,
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors, radius, spacing } from "../theme";

export interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  dark?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Smooth pulsing skeleton placeholder using native-driver opacity animation.
 * Keeps loading-to-content transitions calm and layout-stable without spinners.
 */
export function Skeleton({
  width = "100%",
  height = 14,
  borderRadius = radius.xs,
  dark = false,
  style,
}: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.95,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      accessibilityRole="progressbar"
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: dark
            ? "rgba(255, 255, 255, 0.16)"
            : colors.line,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function SkeletonCard({
  lines = 2,
  showBadgeRow = true,
  style,
}: {
  lines?: number;
  showBadgeRow?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.card, style]}>
      {showBadgeRow ? (
        <View style={styles.rowBetween}>
          <Skeleton width={78} height={20} borderRadius={radius.full} />
          <Skeleton width={92} height={12} />
        </View>
      ) : null}
      <Skeleton width="72%" height={16} />
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          width={idx === lines - 1 ? "55%" : "94%"}
          height={12}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
