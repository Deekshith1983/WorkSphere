import { useCallback, useEffect, useState } from "react";
import {
  Image,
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
  AppCard,
  AppText,
  ErrorState,
  StatusBadge,
  StepDots,
  type WorkSphereStatus,
} from "../../../components";
import { ENV } from "../../../config/env";
import type { IssuesStackParamList } from "../../../navigation/navigationTypes";
import { isApiError } from "../../../services/apiError";
import {
  issueService,
  type IssueDetailsResponse,
} from "../../../services/issueService";
import { tokenStorage } from "../../../services/tokenStorage";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatDueLabel, formatRelativeTime } from "../../../utils/dateUtils";
import { formatShortDate, hasCoordinates } from "../../../utils/taskUtils";
import { LoadingOverlay } from "../../tasks/components/LoadingOverlay";
import { TaskLocationCard } from "../../tasks/components/TaskLocationCard";

type Props = NativeStackScreenProps<IssuesStackParamList, "IssueDetails">;

function buildAbsoluteUrl(relativeUrl: string): string {
  if (relativeUrl.startsWith("http")) return relativeUrl;
  const origin = ENV.API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  return `${origin}${relativeUrl.startsWith("/") ? "" : "/"}${relativeUrl}`;
}

function getIssueSteps(status: string): number {
  switch (status) {
    case "reported":
      return 1;
    case "assigned":
      return 2;
    case "in_progress":
      return 3;
    case "completed":
    case "resolved":
    case "closed":
      return 4;
    default:
      return 1;
  }
}

function getIssueAccent(status: string): string {
  switch (status) {
    case "assigned":
      return colors.info;
    case "in_progress":
      return colors.teal;
    case "completed":
    case "resolved":
    case "closed":
      return colors.success;
    default:
      return colors.warning;
  }
}

export function IssueDetailsScreen({ navigation, route }: Props) {
  const { issueId } = route.params;

  const [issue, setIssue] = useState<IssueDetailsResponse | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void tokenStorage.getAccessToken().then(setToken);
  }, []);

  const loadIssue = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await issueService.getIssueDetails(issueId);
        setIssue(res.data);
      } catch (err) {
        setError(
          isApiError(err) ? err.message : "Unable to load issue details.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [issueId],
  );

  useFocusEffect(
    useCallback(() => {
      void loadIssue(false);
    }, [loadIssue]),
  );

  const badgeStatus = issue
    ? ((issue.status === "resolved" || issue.status === "closed"
        ? "completed"
        : issue.status) as WorkSphereStatus)
    : "reported";
  const accent = issue ? getIssueAccent(issue.status) : colors.warning;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={sizes.iconMd} color={colors.ink} />
        </Pressable>
        <AppText variant="title" color="ink">
          Issue Details
        </AppText>
        <View style={styles.spacer} />
      </View>

      <View style={styles.contentWrap}>
        <LoadingOverlay
          visible={loading && !refreshing}
          message="Loading issue..."
        />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadIssue(false);
            }}
          />
        ) : issue ? (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  void loadIssue(true);
                }}
                tintColor={colors.teal}
                colors={[colors.teal]}
              />
            }
          >
            {/* Summary Card */}
            <AppCard
              variant="elevated"
              accentColor={accent}
              padding="lg"
              style={styles.card}
            >
              <View style={styles.topRow}>
                <StatusBadge status={badgeStatus} />
                <AppText variant="caption" color="muted" tabularNums>
                  {formatRelativeTime(issue.created_at)}
                </AppText>
              </View>

              <AppText variant="h2" color="ink">
                {issue.title}
              </AppText>
            </AppCard>

            {/* Description */}
            <AppCard variant="elevated" padding="lg" style={styles.card}>
              <AppText variant="title" color="ink">
                Description
              </AppText>
              <AppText variant="body" color="textSecondary" style={styles.body}>
                {issue.description?.trim()
                  ? issue.description
                  : "No additional description provided."}
              </AppText>
            </AppCard>

            {/* Assignment & Tracking Info (Read-only for reporter) */}
            <AppCard variant="elevated" padding="lg" style={styles.card}>
              <AppText variant="title" color="ink">
                Tracking & assignment
              </AppText>
              <View style={[styles.infoRow, styles.infoBorder]}>
                <AppText variant="bodySm" color="muted">
                  Issue ID
                </AppText>
                <AppText variant="bodySm" weight="600" color="text" tabularNums>
                  #{issue.id}
                </AppText>
              </View>
              <View style={[styles.infoRow, styles.infoBorder]}>
                <AppText variant="bodySm" color="muted">
                  Reported on
                </AppText>
                <AppText variant="bodySm" weight="600" color="text" tabularNums>
                  {formatShortDate(issue.created_at)}
                </AppText>
              </View>
              <View style={[styles.infoRow, styles.infoBorder]}>
                <AppText variant="bodySm" color="muted">
                  Assigned employee
                </AppText>
                <AppText variant="bodySm" weight="600" color="text" tabularNums>
                  {issue.assigned_to != null
                    ? `Employee #${issue.assigned_to}`
                    : "Pending Admin assignment"}
                </AppText>
              </View>
              <View style={styles.infoRow}>
                <AppText variant="bodySm" color="muted">
                  Deadline
                </AppText>
                <AppText variant="bodySm" weight="600" color="text" tabularNums>
                  {issue.due_at ? formatDueLabel(issue.due_at) : "Not set"}
                </AppText>
              </View>
            </AppCard>

            {/* Location Card */}
            {hasCoordinates(issue.latitude, issue.longitude) ? (
              <TaskLocationCard
                latitude={issue.latitude!}
                longitude={issue.longitude!}
                label={issue.title}
              />
            ) : null}

            {/* Attachments Gallery */}
            <AppCard variant="elevated" padding="lg" style={styles.card}>
              <View style={styles.topRow}>
                <AppText variant="title" color="ink">
                  Photos
                </AppText>
                <AppText variant="caption" color="muted" tabularNums>
                  {issue.attachments.length}{" "}
                  {issue.attachments.length === 1 ? "photo" : "photos"}
                </AppText>
              </View>

              {issue.attachments.length === 0 ? (
                <View style={styles.emptyPhotos}>
                  <Ionicons
                    name="images-outline"
                    size={18}
                    color={colors.muted}
                  />
                  <AppText variant="bodySm" color="muted">
                    No photographs attached to this issue.
                  </AppText>
                </View>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.photoRow}
                >
                  {issue.attachments.map((att) => (
                    <Image
                      key={att.id}
                      source={{
                        uri: buildAbsoluteUrl(att.url),
                        headers: token
                          ? { Authorization: `Bearer ${token}` }
                          : undefined,
                      }}
                      style={styles.photoThumb}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
              )}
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.button,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  spacer: {
    width: 40,
  },
  contentWrap: {
    flex: 1,
    position: "relative",
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["3xl"],
    gap: spacing.lg,
  },
  card: {
    gap: spacing.sm + 2,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  body: {
    lineHeight: 22,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.xs + 2,
  },
  infoBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  taskBadge: {
    backgroundColor: colors.infoBg,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  emptyPhotos: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    paddingVertical: spacing.sm,
  },
  photoRow: {
    gap: spacing.md,
  },
  photoThumb: {
    width: 120,
    height: 90,
    borderRadius: radius.button,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
