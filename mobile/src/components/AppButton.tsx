import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { colors, radius, sizes, spacing, type ColorToken } from "../theme";
import { AppText } from "./AppText";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: "md" | "sm";
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  accessibilityLabel?: string;
  style?: ViewStyle;
}

const VARIANT_CONFIG: Record<
  ButtonVariant,
  { bg: string; pressedBg: string; text: ColorToken; border?: string; spinner: string }
> = {
  primary: {
    bg: colors.teal,
    pressedBg: colors.tealPressed,
    text: "onTeal",
    spinner: colors.onTeal,
  },
  secondary: {
    bg: colors.ink,
    pressedBg: colors.inkElevated,
    text: "onInk",
    spinner: colors.onInk,
  },
  outline: {
    bg: colors.surface,
    pressedBg: colors.surfaceMuted,
    text: "text",
    border: colors.lineStrong,
    spinner: colors.text,
  },
  ghost: {
    bg: "transparent",
    pressedBg: colors.surfaceMuted,
    text: "teal",
    spinner: colors.teal,
  },
  danger: {
    bg: colors.danger,
    pressedBg: "#991B1B",
    text: "onInk",
    spinner: colors.onInk,
  },
};

export function AppButton({
  title,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = true,
  leftIcon,
  rightIcon,
  accessibilityLabel,
  style,
}: AppButtonProps) {
  const scale = useSharedValue(1);
  const [pressed, setPressed] = useState(false);
  const isInactive = disabled || loading;
  const cfg = VARIANT_CONFIG[variant];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      onPressIn={() => {
        if (!isInactive) {
          setPressed(true);
          scale.value = withSpring(0.97, { damping: 18, stiffness: 320 });
        }
      }}
      onPressOut={() => {
        setPressed(false);
        scale.value = withSpring(1, { damping: 18, stiffness: 320 });
      }}
      style={[
        styles.base,
        size === "md" ? styles.sizeMd : styles.sizeSm,
        fullWidth ? styles.fullWidth : undefined,
        {
          backgroundColor: isInactive
            ? variant === "ghost"
              ? "transparent"
              : colors.disabledBg
            : pressed
              ? cfg.pressedBg
              : cfg.bg,
          borderColor:
            cfg.border && !isInactive
              ? cfg.border
              : isInactive && variant === "outline"
                ? colors.line
                : "transparent",
          borderWidth: cfg.border ? 1 : 0,
        },
        animatedStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={disabled ? colors.disabledText : cfg.spinner}
        />
      ) : (
        <View style={styles.content}>
          {leftIcon ? <View style={styles.iconLeft}>{leftIcon}</View> : null}
          <AppText
            variant={size === "md" ? "label" : "bodySm"}
            color={isInactive ? "disabledText" : cfg.text}
            weight={size === "md" ? "600" : "600"}
          >
            {title}
          </AppText>
          {rightIcon ? <View style={styles.iconRight}>{rightIcon}</View> : null}
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.button,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  sizeMd: {
    minHeight: sizes.buttonHeight,
    paddingHorizontal: spacing.xl,
  },
  sizeSm: {
    minHeight: sizes.buttonHeightSm,
    paddingHorizontal: spacing.lg,
  },
  fullWidth: {
    width: "100%",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  iconLeft: {
    marginRight: spacing.sm,
  },
  iconRight: {
    marginLeft: spacing.sm,
  },
});
