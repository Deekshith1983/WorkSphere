import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppCard,
  AppHeader,
  AppText,
  ErrorState,
} from "../../../components";
import type { RootStackParamList } from "../../../navigation/navigationTypes";
import {
  announcementService,
  type AnnouncementItem,
} from "../../../services/announcementService";
import { isApiError } from "../../../services/apiError";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatRelativeTime } from "../../../utils/dateUtils";
import { formatShortDate } from "../../../utils/taskUtils";
import { LoadingOverlay } from "../../tasks/components/LoadingOverlay";

type Props = NativeStackScreenProps<RootStackParamList, "AnnouncementDetails">;

export function AnnouncementDetailsScreen({ navigation, route }: Props) {
  const { announcementId } = route.params;

  const isValidId =
    Number.isInteger(announcementId) && announcementId > 0;

  const [item, setItem] = useState<AnnouncementItem | null>(null);
  const [loading, setLoading] = useState(isValidId);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(
    isValidId ? null : "Invalid announcement reference."
  );

  const loadAnnouncement = useCallback(
    async (isRefresh = false) => {
      if (!isValidId) {
        setError("Invalid announcement reference.");
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await announcementService.getById(announcementId);
        setItem(res.data);
      } catch (err) {
        setError(
          isApiError(err) ? err.message : "Unable to load announcement details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [announcementId, isValidId]
  );

  useFocusEffect(
    useCallback(() => {
      void loadAnnouncement(false);
    }, [loadAnnouncement])
  );

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("MainTabs", {
        screen: "HomeTab",
        params: { screen: "Dashboard" },
      });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        title="Announcement"
        subtitle={isValidId ? `#${announcementId}` : undefined}
        onBack={handleBack}
      />

      <View style={styles.contentWrap}>
        <LoadingOverlay
          visible={loading && !refreshing}
          message="Loading announcement..."
        />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadAnnouncement(false);
            }}
          />
        ) : item ? (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  void loadAnnouncement(true);
                }}
                tintColor={colors.teal}
                colors={[colors.teal]}
              />
            }
          >
            <AppCard variant="elevated" accentColor={colors.teal} padding="xl">
              <View style={styles.badgeRow}>
                <View style={styles.iconCircle}>
                  <Ionicons
                    name="megaphone-outline"
                    size={sizes.iconMd}
                    color={colors.teal}
                  />
                </View>
                <View style={styles.flex}>
                  <AppText variant="caption" weight="600" color="teal">
                    {item.target_type === "individual"
                      ? "Personal Announcement"
                      : "Company Announcement"}
                  </AppText>
                  <AppText variant="caption" color="muted" tabularNums>
                    {formatShortDate(item.created_at)} ·{" "}
                    {formatRelativeTime(item.created_at)}
                    {item.sent_by_name ? ` · ${item.sent_by_name}` : ""}
                  </AppText>
                </View>
              </View>

              <AppText variant="h2" color="text" style={styles.title}>
                {item.title}
              </AppText>

              <AppText variant="body" color="textSecondary" style={styles.body}>
                {item.body}
              </AppText>
            </AppCard>
          </ScrollView>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  contentWrap: {
    flex: 1,
    position: "relative",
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
  flex: {
    flex: 1,
  },
  title: {
    marginBottom: spacing.md,
  },
  body: {
    lineHeight: 23,
  },
});
