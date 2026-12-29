import { StyleSheet, View } from "react-native";

import { colors, radius } from "../theme";

export interface StepDotsProps {
  total: number;
  completed: number;
  activeColor?: string;
}

export function StepDots({
  total,
  completed,
  activeColor = colors.success,
}: StepDotsProps) {
  return (
    <View style={styles.row} accessibilityLabel={`${completed} of ${total} steps completed`}>
      {Array.from({ length: total }).map((_, idx) => {
        const isDone = idx < completed;
        const isCurrent = idx === completed;
        return (
          <View key={idx} style={styles.step}>
            <View
              style={[
                styles.dot,
                isDone
                  ? { backgroundColor: activeColor, borderColor: activeColor }
                  : isCurrent
                    ? { backgroundColor: colors.surface, borderColor: activeColor, borderWidth: 2 }
                    : { backgroundColor: colors.surface, borderColor: colors.lineStrong, borderWidth: 1.5 },
              ]}
            />
            {idx < total - 1 ? (
              <View
                style={[
                  styles.line,
                  { backgroundColor: idx < completed - 1 ? activeColor : colors.line },
                ]}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: radius.full,
  },
  line: {
    width: 14,
    height: 2,
  },
});
