import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
  ErrorState,
} from "../../../components";
import type { RootStackParamList } from "../../../navigation/navigationTypes";
import type { NotificationItem } from "../../../services/notificationService";
import { useNotificationStore } from "../../../store/notificationStore";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatRelativeTime } from "../../../utils/dateUtils";
import { navigateFromNotification } from "../../../utils/notificationRouter";
import { LoadingOverlay } from "../../tasks/components/LoadingOverlay";

type Props = NativeStackScreenProps<RootStackParamList, "Notifications">;

function getNotificationMeta(type: string): {
  label: string;
  accent: string;
  iconBg: string;
  icon: keyof typeof Ionicons.glyphMap;
} {
  const t = type.toLowerCase();
  if (t === "announcement") {
    return {
      label: "Announcement",
      accent: colors.teal,
      iconBg: colors.mint,
      icon: "megaphone-outline",
    };
  }
  if (t.includes("overdue")) {
    return {
      label: "Overdue task",
      accent: colors.danger,
      iconBg: colors.dangerBg,
      icon: "alert-circle-outline",
    };
  }
  if (t.includes("rejection") || t.includes("changes_requested")) {
    return {
      label: t.includes("approved")
        ? "Rejection approved"
        : t.includes("denied")
          ? "Rejection denied"
          : "Changes requested",
      accent: colors.warning,
      iconBg: colors.warningBg,
      icon: "chatbubble-outline",
    };
  }
  if (t.startsWith("task_")) {
    return {
      label: "Task update",
      accent: colors.info,
      iconBg: colors.infoBg,
      icon: "clipboard-outline",
    };
  }
  if (t.startsWith("issue_")) {
    return {
      label: "Issue update",
      accent: colors.warning,
      iconBg: colors.warningBg,
      icon: "warning-outline",
    };
  }
  return {
    label: "Notification",
    accent: colors.teal,
    iconBg: "#ECFDF5",
    icon: "notifications-outline",
  };
}

export function NotificationsScreen({ navigation }: Props) {
  const items = useNotificationStore((s) => s.items);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const loading = useNotificationStore((s) => s.loading);
  const error = useNotificationStore((s) => s.error);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);

  const [refreshing, setRefreshing] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Tick every 30s so relative timestamps ("Just now", "1m ago", "1h ago") stay live
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchNotifications(50);
    }, [fetchNotifications])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications(50);
    setRefreshing(false);
  };

  const isAnnouncement = (item: NotificationItem) =>
    item.type.toLowerCase() === "announcement" || item.announcement_id != null;

  const handlePress = (item: NotificationItem) => {
    if (!isAnnouncement(item)) {
      return;
    }
    if (!item.is_read) {
      void markAsRead(item.id);
    }
    navigateFromNotification({
      type: item.type,
      related_id: item.related_id,
      announcement_id: item.announcement_id,
    });
  };

  const unreadItems = items.filter((n) => !n.is_read);
  const earlierItems = items.filter((n) => n.is_read);

  const renderCard = (item: NotificationItem) => {
    const meta = getNotificationMeta(item.type);
    const announcementCard = isAnnouncement(item);

    return (
      <AppCard
        key={item.id}
        variant="elevated"
        accentColor={!item.is_read ? meta.accent : undefined}
        onPress={announcementCard ? () => handlePress(item) : undefined}
        style={styles.card}
      >
        <View style={styles.row}>
          <View style={[styles.iconBox, { backgroundColor: meta.iconBg }]}>
            <Ionicons name={meta.icon} size={sizes.iconMd} color={meta.accent} />
          </View>

          <View style={styles.content}>
            <View style={styles.topRow}>
              <AppText variant="caption" weight="600" style={{ color: meta.accent }}>
                {meta.label}
              </AppText>
              <View style={styles.timeRow}>
                <AppText variant="caption" color="muted" tabularNums>
                  {formatRelativeTime(item.created_at, nowMs)}
                </AppText>
                {!item.is_read ? <View style={styles.unreadDot} /> : null}
              </View>
            </View>
            <AppText
              variant="subtitle"
              weight={!item.is_read ? "700" : "600"}
              color="text"
              style={styles.title}
            >
              {item.title}
            </AppText>
            <AppText variant="bodySm" color="muted" numberOfLines={2}>
              {item.body}
            </AppText>
          </View>

          {announcementCard ? (
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          ) : null}
        </View>
      </AppCard>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        title="Notifications"
        onBack={() => navigation.goBack()}
        rightAction={
          unreadCount > 0 ? (
            <AppButton
              title="Mark all read"
              variant="ghost"
              size="sm"
              fullWidth={false}
              onPress={() => {
                void markAllAsRead();
              }}
            />
          ) : undefined
        }
      />

      <View style={styles.contentWrap}>
        <LoadingOverlay
          visible={loading && !refreshing && items.length === 0}
          message="Loading notifications..."
        />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void fetchNotifications(50);
            }}
          />
        ) : !loading && items.length === 0 ? (
          <EmptyState
            title="You're all caught up"
            message="Updates about tasks, issues, and announcements will appear here."
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  void handleRefresh();
                }}
                tintColor={colors.teal}
                colors={[colors.teal]}
              />
            }
          >
            {unreadItems.length > 0 ? (
              <View style={styles.section}>
                <AppText variant="caption" color="muted" style={styles.sectionLabel}>
                  Unread ({unreadItems.length})
                </AppText>
                {unreadItems.map(renderCard)}
              </View>
            ) : null}

            {earlierItems.length > 0 ? (
              <View style={styles.section}>
                <AppText variant="caption" color="muted" style={styles.sectionLabel}>
                  Earlier
                </AppText>
                {earlierItems.map(renderCard)}
              </View>
            ) : null}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  contentWrap: {
    flex: 1,
    position: "relative",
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
