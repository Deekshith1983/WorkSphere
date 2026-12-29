import { useEffect, useState } from "react";
import { Linking, Platform, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";

import { AppButton, AppCard, AppText } from "../../../components";
import { colors, radius, spacing } from "../../../theme";

export interface TaskLocationCardProps {
  latitude: number;
  longitude: number;
  radiusM?: number | null;
  label?: string;
}

export function TaskLocationCard({
  latitude,
  longitude,
  radiusM,
  label,
}: TaskLocationCardProps) {
  const [placeName, setPlaceName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const results = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        if (!active || results.length === 0) return;
        const g = results[0];
        const parts = [g.name, g.street, g.district ?? g.city, g.region]
          .filter(Boolean)
          .filter((v, i, arr) => arr.indexOf(v) === i);
        if (parts.length > 0) {
          setPlaceName(parts.slice(0, 3).join(", "));
        }
      } catch {
        // Gracefully fall back to coordinates if geocoding is unavailable
      }
    })();

    return () => {
      active = false;
    };
  }, [latitude, longitude]);

  const handleOpenMap = () => {
    const query = encodeURIComponent(label ?? `${latitude},${longitude}`);
    const url =
      Platform.OS === "ios"
        ? `maps:0,0?q=${query}@${latitude},${longitude}`
        : `geo:${latitude},${longitude}?q=${latitude},${longitude}(${query})`;

    Linking.canOpenURL(url)
      .then((supported) =>
        supported
          ? Linking.openURL(url)
          : Linking.openURL(
              `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
            )
      )
      .catch(() => {
        void Linking.openURL(
          `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
        );
      });
  };

  return (
    <AppCard variant="elevated" padding="lg" style={styles.card}>
      <View style={styles.headerRow}>
        <AppText variant="title" color="ink">
          Task location
        </AppText>
        {radiusM != null ? (
          <View style={styles.radiusBadge}>
            <Ionicons name="radio-outline" size={13} color={colors.teal} />
            <AppText variant="caption" color="teal" weight="600" tabularNums>
              {radiusM} m radius
            </AppText>
          </View>
        ) : null}
      </View>

      {/* Clean visual map preview banner */}
      <View style={styles.previewBox}>
        <View style={styles.gridLineH} />
        <View style={styles.gridLineV} />
        <View style={styles.radiusRing}>
          <View style={styles.pinCircle}>
            <Ionicons name="location" size={20} color="#FFFFFF" />
          </View>
        </View>
        <View style={styles.coordChip}>
          <AppText variant="caption" color="ink" weight="600" tabularNums>
            {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </AppText>
        </View>
      </View>

      {placeName ? (
        <View style={styles.placeRow}>
          <Ionicons name="navigate-outline" size={16} color={colors.teal} />
          <AppText variant="bodySm" color="text" style={styles.placeText}>
            {placeName}
          </AppText>
        </View>
      ) : null}

      <AppButton
        title="Open in Maps"
        variant="outline"
        size="sm"
        onPress={handleOpenMap}
        leftIcon={
          <Ionicons name="map-outline" size={16} color={colors.ink} />
        }
      />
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
    gap: spacing.sm,
  },
  radiusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  previewBox: {
    height: 118,
    borderRadius: radius.button,
    backgroundColor: "#EAEFE9",
    borderWidth: 1,
    borderColor: "#D6E2DC",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  gridLineH: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(19, 35, 63, 0.08)",
  },
  gridLineV: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(19, 35, 63, 0.08)",
  },
  radiusRing: {
    width: 68,
    height: 68,
    borderRadius: radius.full,
    backgroundColor: "rgba(15, 118, 110, 0.14)",
    borderWidth: 1.5,
    borderColor: "rgba(15, 118, 110, 0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  pinCircle: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  coordChip: {
    position: "absolute",
    bottom: spacing.sm,
    right: spacing.sm,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.line,
  },
  placeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs + 2,
  },
  placeText: {
    flex: 1,
  },
});
