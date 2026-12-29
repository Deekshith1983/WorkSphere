import { ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppCard,
  AppHeader,
  AppText,
} from "../../../components";
import type { RootStackParamList } from "../../../navigation/navigationTypes";
import { colors, radius, sizes, spacing } from "../../../theme";

type Props = NativeStackScreenProps<RootStackParamList, "AnnouncementDetails">;

export function AnnouncementDetailsScreen({ navigation, route }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        title="Announcement"
        subtitle={`#${route.params.announcementId}`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(320)}>
          <AppCard variant="elevated" accentColor={colors.teal} padding="xl">
            <View style={styles.badgeRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="megaphone-outline" size={sizes.iconMd} color={colors.teal} />
              </View>
              <View>
                <AppText variant="caption" weight="600" color="teal">
                  Management Announcement
                </AppText>
                <AppText variant="caption" color="muted" tabularNums>
                  Published Tue, 29 Dec · 09:30 AM
                </AppText>
              </View>
            </View>

            <AppText variant="h2" color="text" style={styles.title}>
              Holiday schedule updated
            </AppText>

            <AppText variant="body" color="textSecondary" style={styles.body}>
              The full announcement message loaded from GET /api/v1/announcements/{route.params.announcementId} will be displayed here when API integration is connected.
            </AppText>
          </AppCard>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["3xl"],
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: radius.button,
    backgroundColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    marginBottom: spacing.md,
  },
  body: {
    lineHeight: 23,
  },
});
