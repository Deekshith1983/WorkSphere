import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  AppState,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton, AppCard, AppHeader, AppText } from "../../../components";
import type { ProfileStackParamList } from "../../../navigation/navigationTypes";
import { useAuthStore } from "../../../store/authStore";
import { colors, radius, sizes, spacing } from "../../../theme";

type Props = NativeStackScreenProps<ProfileStackParamList, "Settings">;

function SettingsRow({
  icon,
  iconColor = colors.teal,
  iconBg = colors.mint,
  title,
  subtitle,
  rightText,
  onPress,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  iconBg?: string;
  title: string;
  subtitle?: string;
  rightText?: string;
  onPress?: () => void;
  last?: boolean;
}) {
  const content = (
    <View style={[styles.row, !last ? styles.rowBorder : undefined]}>
      <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={sizes.iconSm + 2} color={iconColor} />
      </View>
      <View style={styles.flex}>
        <AppText variant="bodySm" weight="600" color="ink">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color="muted">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {rightText ? (
        <AppText variant="caption" weight="600" color="textSecondary">
          {rightText}
        </AppText>
      ) : null}
      {onPress ? (
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      ) : null}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => (pressed ? styles.rowPressed : undefined)}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      {content}
    </Pressable>
  );
}

export function SettingsScreen({ navigation }: Props) {
  const logout = useAuthStore((s) => s.logout);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);

  const [notifStatus, setNotifStatus] = useState<string>("Checking...");

  const checkNotificationPermission = useCallback(async () => {
    try {
      const perm = await Notifications.getPermissionsAsync();
      if (perm.status === "granted") setNotifStatus("Allowed");
      else if (perm.status === "denied") setNotifStatus("Blocked");
      else setNotifStatus("Not set");
    } catch {
      setNotifStatus("Unavailable");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void checkNotificationPermission();
    }, [checkNotificationPermission]),
  );

  // Refresh permission status if employee returns from Android system settings
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        void checkNotificationPermission();
      }
    });
    return () => sub.remove();
  }, [checkNotificationPermission]);

  const handleLogoutPress = () => {
    Alert.alert("Log out", "Are you sure you want to log out of WorkSphere?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: () => {
          void logout();
        },
      },
    ]);
  };

  const appName = Constants.expoConfig?.name ?? "WorkSphere";
  const appVersion = Constants.expoConfig?.version ?? "1.0.0";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <AppHeader title="Settings" onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Account */}
        <View style={styles.section}>
          <AppText
            variant="caption"
            weight="600"
            color="muted"
            style={styles.sectionLabel}
          >
            Account
          </AppText>
          <AppCard variant="elevated" padding="sm">
            <SettingsRow
              icon="lock-closed-outline"
              title="Change Password"
              subtitle="Update your account password"
              onPress={() => navigation.navigate("ChangePassword")}
              last
            />
          </AppCard>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <AppText
            variant="caption"
            weight="600"
            color="muted"
            style={styles.sectionLabel}
          >
            Notifications
          </AppText>
          <AppCard variant="elevated" padding="sm">
            <SettingsRow
              icon={
                notifStatus === "Allowed"
                  ? "notifications-outline"
                  : "notifications-off-outline"
              }
              iconColor={
                notifStatus === "Allowed" ? colors.teal : colors.warning
              }
              iconBg={
                notifStatus === "Allowed" ? colors.mint : colors.warningBg
              }
              title="Permission status"
              subtitle="Push & alert delivery on this device"
              rightText={notifStatus}
            />
            <SettingsRow
              icon="open-outline"
              iconColor={colors.info}
              iconBg={colors.infoBg}
              title="Device notification settings"
              subtitle="Manage notifications in Android settings"
              onPress={() => {
                void Linking.openSettings();
              }}
              last
            />
          </AppCard>
        </View>

        <AppButton
          title="Log out"
          variant="danger"
          loading={isSubmitting}
          disabled={isSubmitting}
          onPress={handleLogoutPress}
          leftIcon={
            <Ionicons name="log-out-outline" size={18} color={colors.onInk} />
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["3xl"],
    gap: spacing.xl,
  },
  section: {
    gap: spacing.xs + 2,
  },
  sectionLabel: {
    paddingHorizontal: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowPressed: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.button,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.button,
    alignItems: "center",
    justifyContent: "center",
  },
  flex: {
    flex: 1,
    gap: 2,
  },
});
