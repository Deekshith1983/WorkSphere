import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
} from "../../../components";
import type { RootStackParamList } from "../../../navigation/navigationTypes";
import { colors, radius, sizes, spacing } from "../../../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Notifications">;

interface NotificationPreview {
  id: number;
  category: string;
  title: string;
  body: string;
  time: string;
  unread: boolean;
  accent: string;
  iconBg: string;
  icon: keyof typeof Ionicons.glyphMap;
  announcementId?: number;
}

const INITIAL_NOTIFICATIONS: NotificationPreview[] = [
  {
    id: 1,
    category: "Announcement",
    title: "Holiday schedule updated",
    body: "Tap to read the full announcement from management.",
    time: "10m ago",
    unread: true,
    accent: colors.teal,
    iconBg: colors.mint,
    icon: "megaphone-outline",
    announcementId: 1,
  },
  {
    id: 2,
    category: "Overdue task",
    title: "Generator Oil Level Check",
    body: "Due yesterday · Tap to open task details",
    time: "24m ago",
    unread: true,
    accent: colors.danger,
    iconBg: colors.dangerBg,
    icon: "alert-circle-outline",
  },
  {
    id: 3,
    category: "Changes requested",
    title: "HVAC Compressor Inspection",
    body: "Please add clearer valve photo before resubmitting.",
    time: "1h ago",
    unread: false,
    accent: colors.warning,
    iconBg: colors.warningBg,
    icon: "chatbubble-outline",
  },
  {
    id: 4,
    category: "Attendance",
    title: "Checked in · In time",
    body: "08:52 AM · 40 m from Sector 4 Substation",
    time: "3h ago",
    unread: false,
    accent: colors.success,
    iconBg: colors.successBg,
    icon: "checkmark-circle-outline",
  },
];

export function NotificationsScreen({ navigation }: Props) {
  const [items, setItems] = useState(INITIAL_NOTIFICATIONS);
  const unreadItems = items.filter((n) => n.unread);
  const earlierItems = items.filter((n) => !n.unread);

  const handleMarkAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handlePress = (item: NotificationPreview) => {
    setItems((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
    );
    // Only announcements have a dedicated details screen
    if (item.announcementId) {
      navigation.navigate("AnnouncementDetails", {
        announcementId: item.announcementId,
      });
    }
  };

  const renderCard = (item: NotificationPreview) => (
    <AppCard
      key={item.id}
      variant="elevated"
      accentColor={item.unread ? item.accent : undefined}
      onPress={() => handlePress(item)}
      style={styles.card}
    >
      <View style={styles.row}>
        <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}>
          <Ionicons name={item.icon} size={sizes.iconMd} color={item.accent} />
        </View>

        <View style={styles.content}>
          <View style={styles.topRow}>
            <AppText variant="caption" weight="600" style={{ color: item.accent }}>
              {item.category}
            </AppText>
            <View style={styles.timeRow}>
              <AppText variant="caption" color="muted" tabularNums>
                {item.time}
              </AppText>
              {item.unread ? <View style={styles.unreadDot} /> : null}
            </View>
          </View>
          <AppText variant="subtitle" weight="700" color="text" style={styles.title}>
            {item.title}
          </AppText>
          <AppText variant="bodySm" color="muted" numberOfLines={2}>
            {item.body}
          </AppText>
        </View>

        {item.announcementId ? (
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        ) : null}
      </View>
    </AppCard>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        title="Notifications"
        onBack={() => navigation.goBack()}
        rightAction={
          unreadItems.length > 0 ? (
            <AppButton
              title="Mark all read"
              variant="ghost"
              size="sm"
              fullWidth={false}
              onPress={handleMarkAllRead}
            />
          ) : undefined
        }
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {unreadItems.length > 0 ? (
          <Animated.View entering={FadeInDown.duration(280)} style={styles.section}>
            <AppText variant="caption" color="muted" style={styles.sectionLabel}>
              Unread ({unreadItems.length})
            </AppText>
            {unreadItems.map(renderCard)}
          </Animated.View>
        ) : null}

        {earlierItems.length > 0 ? (
          <Animated.View entering={FadeInDown.delay(60).duration(280)} style={styles.section}>
            <AppText variant="caption" color="muted" style={styles.sectionLabel}>
              Earlier
            </AppText>
            {earlierItems.map(renderCard)}
          </Animated.View>
        ) : null}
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
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm + 2,
  },
  sectionLabel: {
    marginBottom: 2,
  },
  card: {
    marginBottom: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.button,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: 2,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: radius.full,
    backgroundColor: colors.teal,
  },
  title: {
    marginTop: 2,
  },
});
