import { Pressable, ScrollView, StyleSheet } from "react-native";

import { AppText } from "../../../components";
import { colors, radius, spacing } from "../../../theme";
import type { TaskFilterKey } from "../../../utils/taskUtils";

export interface TaskFilterOption {
  key: TaskFilterKey;
  label: string;
  count: number;
}

export interface TaskFilterChipsProps {
  options: TaskFilterOption[];
  selected: TaskFilterKey;
  onSelect: (key: TaskFilterKey) => void;
}

export function TaskFilterChips({
  options,
  selected,
  onSelect,
}: TaskFilterChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroll}
    >
      {options.map((opt) => {
        const active = selected === opt.key;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onSelect(opt.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.chip,
              active ? styles.chipActive : styles.chipIdle,
              pressed ? styles.chipPressed : undefined,
            ]}
          >
            <AppText
              variant="caption"
              weight="600"
              color={active ? "teal" : "muted"}
              tabularNums
            >
              {opt.label} ({opt.count})
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  row: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: colors.mint,
    borderColor: colors.teal,
  },
  chipIdle: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
  },
  chipPressed: {
    opacity: 0.8,
  },
});
