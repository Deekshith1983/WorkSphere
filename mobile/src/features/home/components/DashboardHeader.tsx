import { Image, Pressable, StyleSheet, View } from "react-native";

import { AppText, NotificationBellButton } from "../../../components";
import type { AuthUser } from "../../auth/types/auth.types";
import { colors, radius, spacing } from "../../../theme";
import { formatHeaderDate, getGreeting } from "../../../utils/dateUtils";

const LOGO_SOURCE = require("../../../../assets/worksphere-logo.png");

export interface DashboardHeaderProps {
  user: AuthUser | null;
  unreadCount: number;
  onPressProfile: () => void;
  onPressNotifications: () => void;
}

export function DashboardHeader({
  user,
  unreadCount,
  onPressProfile,
  onPressNotifications,
}: DashboardHeaderProps) {
  const greeting = getGreeting();
  const dateLabel = formatHeaderDate();
  const fullName = user?.name ?? "Employee";
  const designation = user?.designation ?? "Team member";

  return (
    <View style={styles.container}>
      <Pressable
        onPress={onPressProfile}
        style={styles.profileRow}
        accessibilityRole="button"
        accessibilityLabel={`Open profile for ${fullName}`}
        hitSlop={6}
      >
        <View style={styles.avatar}>
          <Image
            source={LOGO_SOURCE}
            style={styles.avatarImage}
            resizeMode="cover"
          />
        </View>

        <View style={styles.textBlock}>
          <AppText variant="caption" color="muted" numberOfLines={1}>
            {dateLabel} · {greeting}
          </AppText>
          <AppText variant="title" color="ink" numberOfLines={1}>
            {fullName}
          </AppText>
          <AppText variant="caption" color="teal" numberOfLines={1}>
            {designation}
          </AppText>
        </View>
      </Pressable>

      <NotificationBellButton
        unreadCount={unreadCount}
        onPress={onPressNotifications}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.canvas,
  },
  profileRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginRight: spacing.md,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.surface,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  textBlock: {
    flex: 1,
  },
});
