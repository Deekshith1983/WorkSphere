import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppCard, AppText } from "../../../components";
import { ENV } from "../../../config/env";
import type { TaskAttachmentItem } from "../../../services/taskService";
import { tokenStorage } from "../../../services/tokenStorage";
import { colors, radius, spacing } from "../../../theme";
import { formatShortDate } from "../../../utils/taskUtils";

export interface TaskAttachmentsSectionProps {
  attachments: TaskAttachmentItem[];
}

function buildAbsoluteUrl(relativeUrl: string): string {
  if (relativeUrl.startsWith("http")) return relativeUrl;
  const origin = ENV.API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  return `${origin}${relativeUrl.startsWith("/") ? "" : "/"}${relativeUrl}`;
}

export function TaskAttachmentsSection({
  attachments,
}: TaskAttachmentsSectionProps) {
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    void tokenStorage.getAccessToken().then(setToken);
  }, []);

  return (
    <AppCard variant="elevated" padding="lg" style={styles.card}>
      <View style={styles.headerRow}>
        <AppText variant="title" color="ink">
          Attachments
        </AppText>
        <AppText variant="caption" color="muted" tabularNums>
          {attachments.length} {attachments.length === 1 ? "file" : "files"}
        </AppText>
      </View>

      {attachments.length === 0 ? (
        <View style={styles.emptyRow}>
          <Ionicons name="images-outline" size={18} color={colors.muted} />
          <AppText variant="bodySm" color="muted">
            No attachments uploaded yet.
          </AppText>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {attachments.map((att) => (
            <View key={att.id} style={styles.thumbCard}>
              <Image
                source={{
                  uri: buildAbsoluteUrl(att.url),
                  headers: token
                    ? { Authorization: `Bearer ${token}` }
                    : undefined,
                }}
                style={styles.thumb}
                resizeMode="cover"
              />
              <AppText variant="caption" color="muted" numberOfLines={1}>
                {formatShortDate(att.uploaded_at)}
              </AppText>
            </View>
          ))}
        </ScrollView>
      )}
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
  },
  emptyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    paddingVertical: spacing.sm,
  },
  row: {
    gap: spacing.md,
  },
  thumbCard: {
    width: 112,
    gap: spacing.xs,
  },
  thumb: {
    width: 112,
    height: 84,
    borderRadius: radius.button,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
