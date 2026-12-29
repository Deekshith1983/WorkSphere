import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppButton, AppText } from "../../../components";
import { colors, radius, spacing } from "../../../theme";

export interface LocationGateBannerProps {
  permissionGranted: boolean;
  servicesEnabled: boolean;
  checking: boolean;
  message: string;
  onAction: () => void;
}

/**
 * Shown whenever foreground location permission is missing or device GPS is off.
 * Check In and Check Out stay disabled until both are enabled.
 */
export function LocationGateBanner({
  permissionGranted,
  servicesEnabled,
  checking,
  message,
  onAction,
}: LocationGateBannerProps) {
  const buttonLabel = !permissionGranted
    ? "Grant location permission"
    : !servicesEnabled
      ? "I turned on GPS · Re-check"
      : "Re-check location";

  return (
    <View style={styles.banner} accessibilityRole="alert">
      <View style={styles.row}>
        <Ionicons
          name={!permissionGranted ? "shield-outline" : "location-outline"}
          size={20}
          color={colors.warning}
        />
        <View style={styles.textWrap}>
          <AppText variant="bodySm" weight="700" color="warning">
            {!permissionGranted
              ? "Location permission required"
              : "Device location is off"}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {message}
          </AppText>
        </View>
      </View>

      <AppButton
        title={buttonLabel}
        variant="outline"
        size="sm"
        loading={checking}
        disabled={checking}
        onPress={onAction}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: radius.card,
    padding: spacing.md + 2,
    gap: spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 2,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
});
