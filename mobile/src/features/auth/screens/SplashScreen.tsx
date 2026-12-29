import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { AppText } from "../../../components";
import { radius, spacing } from "../../../theme";
import { WorkSphereLogoMark } from "../components/WorkSphereLogoMark";

export function SplashScreen() {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 900 }),
        withTiming(1, { duration: 900 })
      ),
      -1,
      true
    );
  }, [pulse]);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Subtle ambient orbital rings matching style-referance/splash */}
      <View style={styles.ringLarge} pointerEvents="none" />
      <View style={styles.ringMedium} pointerEvents="none" />
      <View style={styles.glowBottom} pointerEvents="none" />
      <View style={styles.glowTopRight} pointerEvents="none" />

      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.center}>
          <Animated.View style={[styles.logoWrap, logoStyle]}>
            <WorkSphereLogoMark variant="light" size="lg" />
          </Animated.View>

          <View style={styles.wordmarkRow}>
            <AppText style={styles.wordBold}>Work</AppText>
            <AppText style={styles.wordLight}>Sphere</AppText>
          </View>

          <View style={styles.divider} />

          <AppText variant="body" style={styles.tagline}>
            Work moves together
          </AppText>
        </View>

        <View style={styles.footer}>
          <ActivityIndicator size="small" color="#5EEAD4" />
          <View style={styles.footerTextRow}>
            <Ionicons name="shield-checkmark-outline" size={16} color="#94A3B8" />
            <AppText variant="bodySm" style={styles.footerText}>
              Checking saved login...
            </AppText>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0B192C",
    overflow: "hidden",
  },
  ringLarge: {
    position: "absolute",
    width: 520,
    height: 520,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: "rgba(94, 234, 212, 0.12)",
    top: -120,
    left: -140,
  },
  ringMedium: {
    position: "absolute",
    width: 360,
    height: 360,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: "rgba(94, 234, 212, 0.1)",
    top: 90,
    right: -120,
  },
  glowTopRight: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: radius.full,
    backgroundColor: "rgba(15, 118, 110, 0.22)",
    top: -80,
    right: -60,
  },
  glowBottom: {
    position: "absolute",
    width: 480,
    height: 260,
    borderRadius: radius.full,
    backgroundColor: "rgba(15, 118, 110, 0.18)",
    bottom: -140,
    alignSelf: "center",
  },
  safe: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logoWrap: {
    marginBottom: spacing.xl,
  },
  wordmarkRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  wordBold: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.8,
  },
  wordLight: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "400",
    color: "#CCFBF1",
    letterSpacing: -0.6,
  },
  divider: {
    width: 96,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    marginVertical: spacing.md + 2,
  },
  tagline: {
    color: "rgba(226, 232, 240, 0.85)",
    letterSpacing: 0.2,
  },
  footer: {
    alignItems: "center",
    paddingBottom: spacing["2xl"],
    gap: spacing.md,
  },
  footerTextRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
  },
  footerText: {
    color: "#CBD5E1",
  },
});
