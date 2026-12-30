import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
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

type Props = NativeStackScreenProps<RootStackParamList, "Announcements">;

const PAGE_LIMIT = 15;

export function AnnouncementsScreen({ navigation }: Props) {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPage = useCallback(
    async (nextPage: number, mode: "initial" | "refresh" | "more") => {
      if (mode === "refresh") setRefreshing(true);
      else if (mode === "more") setLoadingMore(true);
      else setLoading(true);

      if (mode !== "more") setError(null);

      try {
        const res = await announcementService.getMyAnnouncements({
          page: nextPage,
          limit: PAGE_LIMIT,
        });
        const fetched = res.data.items;
        const pagination = res.data.pagination;

        setItems((prev) =>
          mode === "more" ? [...prev, ...fetched] : fetched
        );
        setPage(pagination.page);
        setTotalPages(pagination.total_pages);
      } catch (err) {
        if (mode !== "more") {
          setError(
            isApiError(err)
              ? err.message
              : "Unable to load announcements right now."
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useFocusEffect(
    useCallback(() => {
      void loadPage(1, "initial");
    }, [loadPage])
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

  const hasMore = page < totalPages;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        title="Announcements"
        subtitle={
          items.length > 0
            ? `${items.length} ${items.length === 1 ? "update" : "updates"}`
            : "Company updates"
        }
        onBack={handleBack}
      />

      <View style={styles.contentWrap}>
        <LoadingOverlay
          visible={loading && !refreshing && items.length === 0}
          message="Loading announcements..."
        />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadPage(1, "initial");
            }}
          />
        ) : !loading && items.length === 0 ? (
          <EmptyState
            title="No announcements yet"
            message="Company-wide and personal updates from Admin will appear here."
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  void loadPage(1, "refresh");
                }}
                tintColor={colors.teal}
                colors={[colors.teal]}
              />
            }
          >
            {items.map((item) => {
              const isPersonal = item.target_type === "individual";
              return (
                <Pressable
                  key={item.id}
                  onPress={() =>
                    navigation.navigate("AnnouncementDetails", {
                      announcementId: item.id,
                    })
                  }
                >
                  <AppCard
                    variant="elevated"
                    accentColor={isPersonal ? colors.info : colors.teal}
                    padding="lg"
                  >
                    <View style={styles.topRow}>
                      <View
                        style={[
                          styles.badge,
                          isPersonal ? styles.badgePersonal : styles.badgeAll,
                        ]}
                      >
                        <Ionicons
                          name={
                            isPersonal ? "person-outline" : "megaphone-outline"
                          }
                          size={12}
                          color={isPersonal ? colors.info : colors.teal}
                        />
                        <AppText
                          variant="caption"
                          weight="600"
                          style={{
                            color: isPersonal ? colors.info : colors.teal,
                          }}
                        >
                          {isPersonal ? "For you" : "Company-wide"}
                        </AppText>
                      </View>
                      <AppText variant="caption" color="muted" tabularNums>
                        {formatRelativeTime(item.created_at)}
                      </AppText>
                    </View>

                    <AppText
                      variant="subtitle"
                      weight="700"
                      color="text"
                      numberOfLines={2}
                      style={styles.title}
                    >
                      {item.title}
                    </AppText>

                    <AppText
                      variant="bodySm"
                      color="textSecondary"
                      numberOfLines={2}
                      style={styles.body}
                    >
                      {item.body}
                    </AppText>

                    <View style={styles.footerRow}>
                      <View style={styles.metaRow}>
                        <AppText variant="caption" color="muted" tabularNums>
                          {formatShortDate(item.created_at)}
                        </AppText>
                        {item.sent_by_name ? (
                          <AppText
                            variant="caption"
                            color="muted"
                            numberOfLines={1}
                          >
                            · {item.sent_by_name}
                          </AppText>
                        ) : null}
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={sizes.iconSm}
                        color={colors.muted}
                      />
                    </View>
                  </AppCard>
                </Pressable>
              );
            })}

            {hasMore ? (
              <View style={styles.loadMoreWrap}>
                {loadingMore ? (
                  <ActivityIndicator size="small" color={colors.teal} />
                ) : (
                  <AppButton
                    title="Load more"
                    variant="outline"
                    size="sm"
                    fullWidth={false}
                    onPress={() => {
                      void loadPage(page + 1, "more");
                    }}
                  />
                )}
              </View>
            ) : null}
          </ScrollView>
        )}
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
    gap: spacing.md,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  badgeAll: {
    backgroundColor: colors.mint,
  },
  badgePersonal: {
    backgroundColor: colors.infoBg,
  },
  title: {
    marginTop: spacing.sm + 2,
  },
  body: {
    marginTop: spacing.xs,
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  metaRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  loadMoreWrap: {
    alignItems: "center",
    paddingVertical: spacing.md,
  },
});
