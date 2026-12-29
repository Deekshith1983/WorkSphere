import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { navigationRef } from "../navigation/navigationTypes";
import { colors, radius, sizes } from "../theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface NotificationBellButtonProps {
  unreadCount?: number;
  onPress?: () => void;
}

export function NotificationBellButton({
  unreadCount = 0,
  onPress,
}: NotificationBellButtonProps) {
  const scale = useSharedValue(1);
  const [pressed, setPressed] = useState(false);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    if (navigationRef.isReady()) {
      navigationRef.navigate("Notifications");
    }
  };

  return (
    <AnimatedPressable
      onPress={handlePress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={
        unreadCount > 0
          ? `Notifications (${unreadCount} unread)`
          : "Notifications"
      }
      onPressIn={() => {
        setPressed(true);
        scale.value = withSpring(0.92, { damping: 16, stiffness: 340 });
      }}
      onPressOut={() => {
        setPressed(false);
        scale.value = withSpring(1, { damping: 16, stiffness: 340 });
      }}
      style={[
        styles.button,
        pressed ? { backgroundColor: colors.mint } : undefined,
        animatedStyle,
      ]}
    >
      <Ionicons name="notifications-outline" size={sizes.iconMd} color={colors.ink} />
      {unreadCount > 0 ? <View style={styles.dot} /> : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: sizes.touchTarget - 2,
    height: sizes.touchTarget - 2,
    borderRadius: radius.button,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  dot: {
    position: "absolute",
    top: 10,
    right: 11,
    width: 9,
    height: 9,
    borderRadius: radius.full,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
});
