import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppButton, AppCard, AppText } from "../../../components";
import type { AnnouncementItem } from "../../../services/announcementService";
import type { NotificationItem } from "../../../services/notificationService";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatRelativeTime } from "../../../utils/dateUtils";

export interface RecentUpdatesSectionProps {
  announcements: AnnouncementItem[];
  announcementsLoading: boolean;
  announcementsError: string | null;
  onRetryAnnouncements: () => void;
  onOpenAnnouncement: (id: number) => void;

  notifications: NotificationItem[];
  unreadCount: number;
  notificationsLoading: boolean;
  notificationsError: string | null;
  onRetryNotifications: () => void;
  onOpenNotifications: () => void;
}

export function RecentUpdatesSection({
  announcements,
  announcementsLoading,
  announcementsError,
  onRetryAnnouncements,
  onOpenAnnouncement,
  notifications,
  unreadCount,
  notificationsLoading,
  notificationsError,
  onRetryNotifications,
  onOpenNotifications,
}: RecentUpdatesSectionProps) {
  return (
    <View style={styles.wrapper}>
      {/* Recent Announcements */}
      <View style={styles.section}>
        <AppText variant="title" color="text">
          Recent announcements
        </AppText>

        {announcementsError ? (
          <AppCard variant="outlined" padding="lg" style={styles.centerCard}>
            <AppText variant="bodySm" color="danger">
              {announcementsError}
            </AppText>
            <AppButton
              title="Retry"
              variant="outline"
              size="sm"
              fullWidth={false}
              onPress={onRetryAnnouncements}
            />
          </AppCard>
        ) : !announcementsLoading && announcements.length === 0 ? (
          <AppCard variant="outlined" padding="lg" style={styles.centerCard}>
            <Ionicons name="megaphone-outline" size={20} color={colors.muted} />
            <AppText variant="bodySm" color="muted">
              No announcements yet.
            </AppText>
          </AppCard>
        ) : (
          <View style={styles.list}>
            {announcements.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => onOpenAnnouncement(item.id)}
              >
                <AppCard
                  variant="elevated"
                  padding="lg"
                  accentColor={colors.teal}
                >
                  <View style={styles.rowHeader}>
                    <AppText
                      variant="bodySm"
                      weight="700"
                      color="ink"
                      numberOfLines={1}
                      style={styles.flexTitle}
                    >
                      {item.title}
                    </AppText>
                    <AppText variant="caption" color="muted">
                      {formatRelativeTime(item.created_at)}
                    </AppText>
                  </View>
                  <AppText
                    variant="caption"
                    color="muted"
                    numberOfLines={2}
                    style={styles.body}
                  >
                    {item.body}
                  </AppText>
                </AppCard>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Recent Notifications */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText variant="title" color="text">
            Recent notifications
          </AppText>
          <AppButton
            title={unreadCount > 0 ? `${unreadCount} unread` : "View all"}
            variant="ghost"
            size="sm"
            fullWidth={false}
            onPress={onOpenNotifications}
            rightIcon={
              <Ionicons
                name="chevron-forward"
                size={sizes.iconSm}
                color={colors.teal}
              />
            }
          />
        </View>

        {notificationsError ? (
          <AppCard variant="outlined" padding="lg" style={styles.centerCard}>
            <AppText variant="bodySm" color="danger">
              {notificationsError}
            </AppText>
            <AppButton
              title="Retry"
              variant="outline"
              size="sm"
              fullWidth={false}
              onPress={onRetryNotifications}
            />
          </AppCard>
        ) : !notificationsLoading && notifications.length === 0 ? (
          <AppCard variant="outlined" padding="lg" style={styles.centerCard}>
            <Ionicons
              name="notifications-off-outline"
              size={20}
              color={colors.muted}
            />
            <AppText variant="bodySm" color="muted">
              You're all caught up.
            </AppText>
          </AppCard>
        ) : (
          <AppCard variant="elevated" padding="sm" style={styles.notifCard}>
            {notifications.map((notif, idx) => {
              const isLast = idx === notifications.length - 1;
              return (
                <Pressable
                  key={notif.id}
                  onPress={() => {
                    if (notif.announcement_id != null) {
                      onOpenAnnouncement(notif.announcement_id);
                    } else {
                      onOpenNotifications();
                    }
                  }}
                  style={({ pressed }) => [
                    styles.notifRow,
                    !notif.is_read ? styles.notifUnread : undefined,
                    !isLast ? styles.notifBorder : undefined,
                    pressed ? styles.notifPressed : undefined,
                  ]}
                >
                  <View
                    style={[
                      styles.dot,
                      {
                        backgroundColor: notif.is_read
                          ? colors.lineStrong
                          : colors.teal,
                      },
                    ]}
                  />
                  <View style={styles.notifContent}>
                    <View style={styles.rowHeader}>
                      <AppText
                        variant="bodySm"
                        weight={notif.is_read ? "500" : "700"}
                        color="text"
                        numberOfLines={1}
                        style={styles.flexTitle}
                      >
                        {notif.title}
                      </AppText>
                      <AppText variant="caption" color="muted">
                        {formatRelativeTime(notif.created_at)}
                      </AppText>
                    </View>
                    <AppText
                      variant="caption"
                      color="muted"
                      numberOfLines={2}
                      style={styles.body}
                    >
                      {notif.body}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </AppCard>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xl,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  centerCard: {
    alignItems: "center",
    gap: spacing.xs + 2,
  },
  list: {
    gap: spacing.md,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  flexTitle: {
    flex: 1,
  },
  body: {
    marginTop: 3,
  },
  notifCard: {
    overflow: "hidden",
  },
  notifRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    gap: spacing.sm + 2,
  },
  notifUnread: {
    backgroundColor: "#F0FDF9",
  },
  notifBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  notifPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    marginTop: 6,
  },
  notifContent: {
    flex: 1,
  },
});
