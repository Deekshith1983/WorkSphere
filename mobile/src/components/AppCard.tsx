import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { colors, radius, shadows, spacing } from "../theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface AppCardProps {
  children: React.ReactNode;
  variant?: "elevated" | "outlined" | "muted" | "hero";
  accentColor?: string;
  padding?: keyof typeof spacing;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: ViewStyle;
}

export function AppCard({
  children,
  variant = "elevated",
  accentColor,
  padding = "lg",
  onPress,
  accessibilityLabel,
  style,
}: AppCardProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const variantStyle: ViewStyle =
    variant === "hero"
      ? {
          backgroundColor: colors.ink,
          borderWidth: 0,
          ...shadows.hero,
        }
      : variant === "muted"
        ? {
            backgroundColor: colors.surfaceMuted,
            borderWidth: 1,
            borderColor: colors.line,
          }
        : variant === "outlined"
          ? {
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.line,
            }
          : {
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.line,
              ...shadows.card,
            };

  const innerContent = (
    <>
      {accentColor ? (
        <View style={[styles.accentBar, { backgroundColor: accentColor }]} />
      ) : null}
      <View
        style={[
          { padding: spacing[padding] },
          accentColor ? { paddingLeft: spacing[padding] + spacing.xs } : undefined,
        ]}
      >
        {children}
      </View>
    </>
  );

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPressIn={() => {
          scale.value = withSpring(0.985, { damping: 20, stiffness: 320 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 20, stiffness: 320 });
        }}
        style={[styles.card, variantStyle, animatedStyle, style]}
      >
        {innerContent}
      </AnimatedPressable>
    );
  }

  return <View style={[styles.card, variantStyle, style]}>{innerContent}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    overflow: "hidden",
    position: "relative",
  },
  accentBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
});
