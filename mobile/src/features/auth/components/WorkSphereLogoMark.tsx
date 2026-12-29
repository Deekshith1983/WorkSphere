import { StyleSheet, View } from "react-native";

import { colors, radius } from "../../../theme";

export interface WorkSphereLogoMarkProps {
  variant?: "dark" | "light";
  size?: "md" | "lg";
}

/**
 * Geometric WorkSphere "W" emblem matching style-referance/splash and login.
 */
export function WorkSphereLogoMark({
  variant = "dark",
  size = "md",
}: WorkSphereLogoMarkProps) {
  const scale = size === "lg" ? 1.25 : 1;
  const strokeColor = variant === "light" ? "#2DD4BF" : colors.ink;
  const dotColor = variant === "light" ? "#99F6E4" : "#DC4A2D";
  const sideDotColor = variant === "light" ? "#2DD4BF" : "transparent";

  return (
    <View
      style={[
        styles.container,
        { transform: [{ scale }] },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* Top accent dots */}
      <View style={styles.dotsRow}>
        <View
          style={[
            styles.sideDot,
            { backgroundColor: sideDotColor },
          ]}
        />
        <View
          style={[
            styles.centerDot,
            { backgroundColor: dotColor },
          ]}
        />
        <View
          style={[
            styles.sideDot,
            { backgroundColor: sideDotColor },
          ]}
        />
      </View>

      {/* Stylized W strokes */}
      <View style={styles.wRow}>
        <View
          style={[
            styles.bar,
            styles.barLeftOuter,
            { backgroundColor: strokeColor },
          ]}
        />
        <View
          style={[
            styles.bar,
            styles.barLeftInner,
            { backgroundColor: strokeColor },
          ]}
        />
        <View
          style={[
            styles.bar,
            styles.barRightInner,
            { backgroundColor: strokeColor },
          ]}
        />
        <View
          style={[
            styles.bar,
            styles.barRightOuter,
            { backgroundColor: strokeColor },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 64,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: 50,
    marginBottom: 4,
  },
  centerDot: {
    width: 9,
    height: 9,
    borderRadius: radius.full,
    marginBottom: 4,
  },
  sideDot: {
    width: 7,
    height: 7,
    borderRadius: radius.full,
    marginTop: 4,
  },
  wRow: {
    position: "relative",
    width: 56,
    height: 28,
  },
  bar: {
    position: "absolute",
    top: 0,
    width: 7,
    height: 28,
    borderRadius: radius.full,
  },
  barLeftOuter: {
    left: 6,
    transform: [{ rotate: "-26deg" }],
  },
  barLeftInner: {
    left: 19,
    height: 24,
    top: 3,
    transform: [{ rotate: "28deg" }],
  },
  barRightInner: {
    right: 19,
    height: 24,
    top: 3,
    transform: [{ rotate: "-28deg" }],
  },
  barRightOuter: {
    right: 6,
    transform: [{ rotate: "26deg" }],
  },
});
