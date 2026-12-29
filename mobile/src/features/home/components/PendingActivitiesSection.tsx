import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppCard, AppText } from "../../../components";
import { colors, radius, spacing } from "../../../theme";
import type { PendingActivity } from "../types/dashboard.types";

export interface PendingActivitiesSectionProps {
  items: PendingActivity[];
  loading: boolean;
  onPressItem: (item: PendingActivity) => void;
}

const TONE_MAP = {
  danger: { bg: colors.dangerBg, fg: colors.danger },
  warning: { bg: colors.warningBg, fg: colors.warning },
  info: { bg: colors.infoBg, fg: colors.info },
  teal: { bg: "#CCFBF1", fg: colors.teal },
} as const;

export function PendingActivitiesSection({
  items,
  loading,
  onPressItem,
}: PendingActivitiesSectionProps) {
  if (!loading && items.length === 0) {
    return null;
  }

  if (loading && items.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <AppText variant="title" color="text">
        Pending activities
      </AppText>

      <AppCard variant="elevated" padding="sm" style={styles.card}>
        {items.map((item, idx) => {
          const tone = TONE_MAP[item.tone];
          const isLast = idx === items.length - 1;
          return (
            <Pressable
              key={item.id}
              onPress={() => onPressItem(item)}
              style={({ pressed }) => [
                styles.row,
                !isLast ? styles.rowBorder : undefined,
                pressed ? styles.rowPressed : undefined,
              ]}
              accessibilityRole="button"
              accessibilityLabel={item.title}
            >
              <View style={[styles.iconWrap, { backgroundColor: tone.bg }]}>
                <Ionicons name={item.icon} size={18} color={tone.fg} />
              </View>
              <View style={styles.textWrap}>
                <AppText variant="bodySm" weight="600" color="text">
                  {item.title}
                </AppText>
                <AppText variant="caption" color="muted" numberOfLines={1}>
                  {item.subtitle}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.muted} />
            </Pressable>
          );
        })}
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  card: {
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.button,
    alignItems: "center",
    justifyContent: "center",
  },
  textWrap: {
    flex: 1,
    gap: 1,
  },
});
