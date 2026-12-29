import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton, AppCard, AppInput, AppText } from "../../../components";
import { useLocationStatus } from "../../../hooks/useLocationStatus";
import type { IssuesStackParamList } from "../../../navigation/navigationTypes";
import { isApiError } from "../../../services/apiError";
import { issueService } from "../../../services/issueService";
import { colors, radius, sizes, spacing } from "../../../theme";
import {
  AttachmentPickerSection,
  type SelectedAttachment,
} from "../../tasks/components/AttachmentPickerSection";
import { LoadingOverlay } from "../../tasks/components/LoadingOverlay";

type Props = NativeStackScreenProps<IssuesStackParamList, "ReportIssue">;

export function ReportIssueScreen({ navigation }: Props) {
  const location = useLocationStatus();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedAttachment[]>(
    []
  );
  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number | null;
  } | null>(null);
  const [capturingGps, setCapturingGps] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    description?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdIssueId, setCreatedIssueId] = useState<number | null>(null);

  const handleCaptureGps = async () => {
    setCapturingGps(true);
    setSubmitError(null);
    try {
      const current = await location.getCurrentCoordinates();
      setCoords(current);
    } catch (err) {
      Alert.alert(
        "Location unavailable",
        err instanceof Error
          ? err.message
          : "Unable to capture GPS location. You can still report the issue without it."
      );
    } finally {
      setCapturingGps(false);
    }
  };

  const handleSubmit = async () => {
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const nextErrors: { title?: string; description?: string } = {};

    if (trimmedTitle.length < 2) {
      nextErrors.title = "Issue title is required (at least 2 characters).";
    }
    if (trimmedDesc.length > 0 && trimmedDesc.length < 5) {
      nextErrors.description = "Please provide a bit more detail (at least 5 characters).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    setSubmitting(true);

    let issueId = createdIssueId;

    try {
      if (issueId === null) {
        const res = await issueService.reportIssue({
          title: trimmedTitle,
          description: trimmedDesc || null,
          latitude: coords?.latitude ?? null,
          longitude: coords?.longitude ?? null,
        });
        issueId = res.data.id;
        setCreatedIssueId(issueId);
      }

      if (selectedPhotos.length > 0) {
        setUploadProgress(0);
        await issueService.uploadAttachments(
          issueId,
          selectedPhotos.map((p) => ({
            uri: p.uri,
            name: p.name,
            mimeType: p.mimeType,
          })),
          (percent) => setUploadProgress(percent)
        );
        setSelectedPhotos([]);
      }

      Alert.alert(
        "Issue reported",
        "Your issue has been submitted and is now awaiting Admin review.",
        [
          {
            text: "OK",
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (err) {
      const msg = isApiError(err)
        ? err.message
        : "Unable to submit issue. Please try again.";
      setSubmitError(
        issueId !== null
          ? `Issue #${issueId} was created, but photo upload failed: ${msg}. Tap Submit to retry uploading photos.`
          : msg
      );
    } finally {
      setUploadProgress(null);
      setSubmitting(false);
    }
  };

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
          Report Issue
        </AppText>
        <AppText variant="caption" color="muted" tabularNums>
          {selectedPhotos.length}/5 photos
        </AppText>
      </View>

      <KeyboardAvoidingView
        style={styles.contentWrap}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <LoadingOverlay
          visible={submitting && uploadProgress === null}
          message="Submitting issue..."
        />

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Photos */}
          <AppCard variant="elevated" padding="lg">
            <AttachmentPickerSection
              attachments={selectedPhotos}
              onChange={setSelectedPhotos}
              disabled={submitting}
              uploadProgress={uploadProgress}
            />
          </AppCard>

          {/* Details Form */}
          <AppCard variant="elevated" padding="lg" style={styles.formCard}>
            <AppInput
              label="Issue title *"
              placeholder="e.g., Coolant Valve Leak"
              value={title}
              onChangeText={(value) => {
                setTitle(value);
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              editable={!submitting && createdIssueId === null}
              maxLength={200}
              error={fieldErrors.title}
            />

            <AppInput
              label="Description"
              placeholder="Describe the problem, location details, and safety impact..."
              value={description}
              onChangeText={(value) => {
                setDescription(value);
                if (fieldErrors.description) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    description: undefined,
                  }));
                }
              }}
              multiline
              numberOfLines={4}
              editable={!submitting && createdIssueId === null}
              maxLength={5000}
              error={fieldErrors.description}
            />
          </AppCard>

          {/* Optional GPS Location */}
          <AppCard variant="elevated" padding="lg" style={styles.locCard}>
            <View style={styles.locHeader}>
              <AppText variant="bodySm" weight="600" color="ink">
                Location (optional)
              </AppText>
              <AppButton
                title={coords ? "Refresh GPS" : "Capture GPS"}
                variant="ghost"
                size="sm"
                fullWidth={false}
                loading={capturingGps}
                disabled={capturingGps || submitting || createdIssueId !== null}
                onPress={() => {
                  void handleCaptureGps();
                }}
              />
            </View>

            {coords ? (
              <View style={styles.locPill}>
                <Ionicons name="location" size={16} color={colors.teal} />
                <AppText
                  variant="caption"
                  color="teal"
                  weight="600"
                  tabularNums
                  style={styles.flex}
                >
                  {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
                  {coords.accuracy != null
                    ? ` (±${Math.round(coords.accuracy)} m)`
                    : ""}
                </AppText>
                {!submitting && createdIssueId === null ? (
                  <Pressable
                    onPress={() => setCoords(null)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Clear location"
                  >
                    <Ionicons name="close" size={16} color={colors.teal} />
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <AppText variant="caption" color="muted">
                Capture your current GPS coordinates to help Admin locate this
                issue.
              </AppText>
            )}
          </AppCard>

          {submitError ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={colors.danger}
              />
              <AppText variant="bodySm" color="danger" style={styles.flex}>
                {submitError}
              </AppText>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <AppButton
            title={
              createdIssueId !== null ? "Retry Photo Upload" : "Submit Issue"
            }
            variant="primary"
            loading={submitting}
            disabled={submitting}
            onPress={() => {
              void handleSubmit();
            }}
            leftIcon={
              <Ionicons name="send-outline" size={16} color={colors.onTeal} />
            }
          />
        </View>
      </KeyboardAvoidingView>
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
  contentWrap: {
    flex: 1,
    position: "relative",
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["2xl"],
    gap: spacing.lg,
  },
  formCard: {
    gap: spacing.md,
  },
  locCard: {
    gap: spacing.sm,
  },
  locHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  locPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: colors.mintBorder,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  flex: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
