import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppCard, AppText, AuthenticatedImage } from "../../../components";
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

export function TaskAttachmentsSection({
  attachments,
  title = "Attachments",
}: TaskAttachmentsSectionProps) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [retrySeed, setRetrySeed] = useState(0);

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
          {attachments.map((att, index) => (
            <Pressable
              key={att.id}
              onPress={() => setPreviewIndex(index)}
              style={styles.thumbCard}
              accessibilityRole="button"
              accessibilityLabel={`Preview photo ${index + 1}`}
            >
              <View style={styles.thumbBox}>
                <AuthenticatedImage
                  url={att.url}
                  cacheKey={retrySeed > 0 ? retrySeed : undefined}
                  style={styles.thumb}
                  resizeMode="cover"
                  fallback={
                    <Pressable
                      onPress={() => setRetrySeed((s) => s + 1)}
                      style={styles.fallbackBox}
                    >
                      <Ionicons
                        name="refresh-outline"
                        size={18}
                        color={colors.muted}
                      />
                      <AppText variant="caption" color="muted">
                        Tap to retry
                      </AppText>
                    </Pressable>
                  }
                />
              </View>
              <AppText variant="caption" color="muted" numberOfLines={1}>
                {formatShortDate(att.uploaded_at)}
              </AppText>
            </Pressable>
          ))}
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
                    previewItem?.uploaded_at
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
            {previewItem ? (
              <AuthenticatedImage
                url={previewItem.url}
                cacheKey={retrySeed > 0 ? retrySeed : undefined}
                style={styles.modalImage}
                resizeMode="contain"
                fallback={
                  <Pressable
                    onPress={() => setRetrySeed((s) => s + 1)}
                    style={styles.modalFallback}
                  >
                    <Ionicons
                      name="refresh-outline"
                      size={28}
                      color="#FFFFFF"
                    />
                    <AppText variant="bodySm" style={styles.modalTitle}>
                      Unable to load photo. Tap to retry.
                    </AppText>
                  </Pressable>
                }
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
                        : prev - 1
                  )
                }
                style={styles.navBtn}
                accessibilityRole="button"
                accessibilityLabel="Previous photo"
              >
                <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
              </Pressable>
              <Pressable
                onPress={() =>
                  setPreviewIndex((prev) =>
                    prev === null
                      ? null
                      : prev === attachments.length - 1
                        ? 0
                        : prev + 1
                  )
                }
                style={styles.navBtn}
                accessibilityRole="button"
                accessibilityLabel="Next photo"
              >
                <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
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
    gap: spacing.sm + 2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  emptyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  row: {
    gap: spacing.sm + 2,
    paddingVertical: 2,
  },
  thumbCard: {
    width: 100,
    gap: 4,
  },
  thumbBox: {
    width: 100,
    height: 100,
    borderRadius: radius.button,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  thumb: {
    width: 100,
    height: 100,
  },
  fallbackBox: {
    width: 100,
    height: 100,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: spacing.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.94)",
    justifyContent: "space-between",
    paddingTop: 52,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
  },
  modalTitle: {
    color: "#FFFFFF",
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalImageWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
  },
  modalImage: {
    width: "100%",
    height: "100%",
  },
  modalFallback: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  modalNav: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.xl,
  },
  navBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
});
