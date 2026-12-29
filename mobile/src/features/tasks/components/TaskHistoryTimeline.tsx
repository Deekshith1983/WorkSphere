import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppCard, AppText } from "../../../components";
import type { TaskUpdateItem } from "../../../services/taskService";
import { colors, radius, spacing } from "../../../theme";
import { formatRelativeTime } from "../../../utils/dateUtils";
import { getUpdateEventLabel } from "../../../utils/taskUtils";

export interface TaskHistoryTimelineProps {
  updates: TaskUpdateItem[];
  currentUserId?: number;
}

export function TaskHistoryTimeline({
  updates,
  currentUserId,
}: TaskHistoryTimelineProps) {
  return (
    <AppCard variant="elevated" padding="lg" style={styles.card}>
      <View style={styles.headerRow}>
        <AppText variant="title" color="ink">
          Updates & history
        </AppText>
        <AppText variant="caption" color="muted" tabularNums>
          {updates.length} {updates.length === 1 ? "entry" : "entries"}
        </AppText>
      </View>

      {updates.length === 0 ? (
        <View style={styles.emptyRow}>
          <Ionicons name="time-outline" size={18} color={colors.muted} />
          <AppText variant="bodySm" color="muted">
            No updates recorded yet.
          </AppText>
        </View>
      ) : (
        <View style={styles.list}>
          {updates.map((entry) => {
            const isEmployee =
              currentUserId != null && entry.user_id === currentUserId;
            const actorLabel = isEmployee ? "You" : "Manager / Admin";
            const accent = isEmployee ? colors.teal : colors.warning;
            const boxBg = isEmployee ? "#F8FAFC" : "#FFFBEB";

            return (
              <View
                key={entry.id}
                style={[
                  styles.entryBox,
                  {
                    backgroundColor: boxBg,
                    borderLeftColor: accent,
                  },
                ]}
              >
                <View style={styles.entryHeader}>
                  <View style={styles.actorRow}>
                    <AppText
                      variant="bodySm"
                      weight="700"
                      style={{ color: isEmployee ? colors.ink : "#92400E" }}
                    >
                      {getUpdateEventLabel(entry.status)}
                    </AppText>
                    <View
                      style={[
                        styles.actorPill,
                        {
                          backgroundColor: isEmployee ? "#E6FFFA" : "#FEF3C7",
                        },
                      ]}
                    >
                      <AppText
                        variant="caption"
                        weight="600"
                        style={{ color: isEmployee ? colors.teal : "#92400E" }}
                      >
                        {actorLabel}
                      </AppText>
                    </View>
                  </View>

                  <AppText variant="caption" color="muted" tabularNums>
                    {formatRelativeTime(entry.created_at)}
                  </AppText>
                </View>

                {entry.note ? (
                  <AppText variant="bodySm" color="textSecondary" style={styles.note}>
                    {entry.note}
                  </AppText>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  emptyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    paddingVertical: spacing.sm,
  },
  list: {
    gap: spacing.sm + 2,
  },
  entryBox: {
    borderRadius: radius.button,
    borderLeftWidth: 3.5,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.line,
    gap: spacing.xs,
  },
  entryHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  actorRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs + 2,
  },
  actorPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: radius.full,
  },
  note: {
    lineHeight: 20,
  },
});
