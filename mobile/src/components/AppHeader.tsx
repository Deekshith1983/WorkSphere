import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useNotificationStore } from "../store/notificationStore";
import { colors, radius, sizes, spacing } from "../theme";
import { AppText } from "./AppText";
import { NotificationBellButton } from "./NotificationBellButton";

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  showNotifications?: boolean;
  unreadCount?: number;
}

export function AppHeader({
  title,
  subtitle,
  onBack,
  rightAction,
  showNotifications = false,
  unreadCount,
}: AppHeaderProps) {
  const storeUnreadCount = useNotificationStore((s) => s.unreadCount);
  const resolvedUnreadCount = unreadCount ?? storeUnreadCount;
  return (
    <View style={styles.container}>
      <View style={styles.left}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            style={({ pressed }) => [
              styles.backBtn,
              pressed ? { backgroundColor: colors.surfaceMuted } : undefined,
            ]}
          >
            <Ionicons name="arrow-back" size={sizes.iconMd} color={colors.ink} />
          </Pressable>
        ) : null}

        <View style={styles.titleBlock}>
          {subtitle ? (
            <AppText variant="caption" color="muted" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
          <AppText variant="title" color="text" numberOfLines={1}>
            {title}
          </AppText>
        </View>
      </View>

      {rightAction ? (
        <View style={styles.right}>{rightAction}</View>
      ) : showNotifications ? (
        <View style={styles.right}>
          <NotificationBellButton unreadCount={resolvedUnreadCount} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: sizes.headerHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.canvas,
  },
  left: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: spacing.md,
  },
  backBtn: {
    width: sizes.touchTarget - 4,
    height: sizes.touchTarget - 4,
    borderRadius: radius.button,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  titleBlock: {
    flex: 1,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
  },
});
