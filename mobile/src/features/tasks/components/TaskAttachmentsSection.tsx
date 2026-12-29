import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppCard, AppText } from "../../../components";
import { ENV } from "../../../config/env";
import { tokenStorage } from "../../../services/tokenStorage";
import { colors, radius, spacing } from "../../../theme";
import { formatShortDate } from "../../../utils/taskUtils";

export interface AttachmentDisplayItem {
  id: number;
  url: string;
  uploaded_at: string;
}

export interface TaskAttachmentsSectionProps {
  attachments: AttachmentDisplayItem[];
  title?: string;
}

function buildAbsoluteUrl(relativeUrl: string): string {
  if (relativeUrl.startsWith("http")) return relativeUrl;
  const origin = ENV.API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  return `${origin}${relativeUrl.startsWith("/") ? "" : "/"}${relativeUrl}`;
}

export function TaskAttachmentsSection({
  attachments,
  title = "Attachments",
}: TaskAttachmentsSectionProps) {
  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [failedIds, setFailedIds] = useState<Record<number, boolean>>({});
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void tokenStorage
      .getAccessToken()
      .then((t) => {
        if (active) setToken(t);
      })
      .finally(() => {
        if (active) setTokenLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const previewItem =
    previewIndex !== null ? (attachments[previewIndex] ?? null) : null;

  return (
    <AppCard variant="elevated" padding="lg" style={styles.card}>
      <View style={styles.headerRow}>
        <AppText variant="title" color="ink">
          {title}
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
          {attachments.map((att, index) => {
            const hasFailed = Boolean(failedIds[att.id]);
            const imageUri = buildAbsoluteUrl(att.url);

            return (
              <Pressable
                key={att.id}
                onPress={() => {
                  if (token && !hasFailed) {
                    setPreviewIndex(index);
                  }
                }}
                style={styles.thumbCard}
                accessibilityRole="button"
                accessibilityLabel={`Preview photo ${index + 1}`}
              >
                <View style={styles.thumbBox}>
                  {!tokenLoaded ? (
                    <ActivityIndicator size="small" color={colors.teal} />
                  ) : !token || hasFailed ? (
                    <View style={styles.fallbackBox}>
                      <Ionicons
                        name="image-outline"
                        size={20}
                        color={colors.muted}
                      />
                      <AppText variant="caption" color="muted">
                        Unavailable
                      </AppText>
                    </View>
                  ) : (
                    <Image
                      key={`${att.id}-${token}`}
                      source={{
                        uri: imageUri,
                        headers: { Authorization: `Bearer ${token}` },
                      }}
                      style={styles.thumb}
                      resizeMode="cover"
                      onError={() =>
                        setFailedIds((prev) => ({ ...prev, [att.id]: true }))
                      }
                    />
                  )}
                </View>
                <AppText variant="caption" color="muted" numberOfLines={1}>
                  {formatShortDate(att.uploaded_at)}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* Full-screen photo preview modal */}
      <Modal
        visible={previewItem !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPreviewIndex(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalHeader}>
            <AppText variant="bodySm" weight="600" style={styles.modalTitle}>
              {previewIndex !== null
                ? `${previewIndex + 1} / ${attachments.length} · ${formatShortDate(
                    previewItem?.uploaded_at,
                  )}`
                : ""}
            </AppText>
            <Pressable
              onPress={() => setPreviewIndex(null)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close preview"
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </Pressable>
          </View>

          <View style={styles.modalImageWrap}>
            {previewItem && token ? (
              <Image
                key={`preview-${previewItem.id}-${token}`}
                source={{
                  uri: buildAbsoluteUrl(previewItem.url),
                  headers: { Authorization: `Bearer ${token}` },
                }}
                style={styles.modalImage}
                resizeMode="contain"
              />
            ) : null}
          </View>

          {attachments.length > 1 && previewIndex !== null ? (
            <View style={styles.modalNav}>
              <Pressable
                onPress={() =>
                  setPreviewIndex((prev) =>
                    prev === null
                      ? null
                      : prev === 0
                        ? attachments.length - 1
                        : prev - 1,
                  )
                }
                style={styles.navBtn}
                accessibilityRole="button"
                accessibilityLabel="Previous photo"
              >
                <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
              </Pressable>

              <Pressable
                onPress={() =>
                  setPreviewIndex((prev) =>
                    prev === null ? null : (prev + 1) % attachments.length,
                  )
                }
                style={styles.navBtn}
                accessibilityRole="button"
                accessibilityLabel="Next photo"
              >
                <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>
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
  thumbBox: {
    width: 112,
    height: 84,
    borderRadius: radius.button,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  fallbackBox: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(5, 10, 20, 0.96)",
    justifyContent: "space-between",
    paddingVertical: spacing["3xl"],
    paddingHorizontal: spacing.lg,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.lg,
  },
  modalTitle: {
    color: "#FFFFFF",
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalImageWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: spacing.lg,
  },
  modalImage: {
    width: "100%",
    height: "100%",
  },
  modalNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing["2xl"],
    paddingBottom: spacing.md,
  },
  navBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
});
