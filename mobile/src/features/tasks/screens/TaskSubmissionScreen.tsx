import { useCallback, useState } from "react";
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
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
  ErrorState,
  PriorityBadge,
  StatusBadge,
  type WorkSphereStatus,
} from "../../../components";
import type { TasksStackParamList } from "../../../navigation/navigationTypes";
import { isApiError } from "../../../services/apiError";
import {
  taskService,
  type TaskDetailsResponse,
} from "../../../services/taskService";
import { useAuthStore } from "../../../store/authStore";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatDueLabel } from "../../../utils/dateUtils";
import { getDisplayTaskStatus } from "../../../utils/taskUtils";
import {
  AttachmentPickerSection,
  type SelectedAttachment,
} from "../components/AttachmentPickerSection";
import { LoadingOverlay } from "../components/LoadingOverlay";
import { TaskAttachmentsSection } from "../components/TaskAttachmentsSection";
import { TaskHistoryTimeline } from "../components/TaskHistoryTimeline";

type Props = NativeStackScreenProps<TasksStackParamList, "TaskSubmission">;

export function TaskSubmissionScreen({ navigation, route }: Props) {
  const { taskId } = route.params;
  const user = useAuthStore((s) => s.user);

  const [task, setTask] = useState<TaskDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [summary, setSummary] = useState("");
  const [summaryError, setSummaryError] = useState<string | undefined>();
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedAttachment[]>(
    []
  );
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadTask = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await taskService.getTaskDetails(taskId);
      setTask(res.data);
    } catch (err) {
      setError(
        isApiError(err) ? err.message : "Unable to load task details."
      );
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useFocusEffect(
    useCallback(() => {
      void loadTask();
    }, [loadTask])
  );

  const performSubmit = async (trimmedSummary: string) => {
    setSubmitting(true);
    setSubmitError(null);
    let photosUploaded = false;

    try {
      // Upload any new proof photos BEFORE submitting (while task is still in_progress)
      if (selectedPhotos.length > 0) {
        setUploadProgress(0);
        await taskService.uploadAttachments(
          taskId,
          selectedPhotos.map((p) => ({
            uri: p.uri,
            name: p.name,
            mimeType: p.mimeType,
          })),
          (percent) => setUploadProgress(percent)
        );
        photosUploaded = true;
        setSelectedPhotos([]);
        setUploadProgress(null);
      }

      await taskService.submitTask(taskId, trimmedSummary);
      Alert.alert(
        "Work submitted",
        photosUploaded
          ? "Your proof photos and completed work have been sent for Manager / Admin review."
          : "Your task has been sent for Manager / Admin review.",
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
        : "Submission failed. Your summary is preserved — please try again.";
      setSubmitError(
        photosUploaded
          ? `Photos were uploaded, but final submission failed: ${msg}`
          : msg
      );
      if (photosUploaded) {
        void loadTask();
      }
    } finally {
      setUploadProgress(null);
      setSubmitting(false);
    }
  };

  const handleConfirmSubmit = () => {
    if (!task) return;
    const trimmed = summary.trim();
    if (trimmed.length < 10) {
      setSummaryError(
        "Please provide a final work summary (at least 10 characters)."
      );
      return;
    }

    setSummaryError(undefined);
    setSubmitError(null);

    Alert.alert(
      "Submit task for review?",
      "Once submitted, you cannot add progress updates while it awaits review. Admin may approve it or request changes.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Submit Task",
          onPress: () => {
            void performSubmit(trimmed);
          },
        },
      ]
    );
  };

  const displayStatus = task
    ? getDisplayTaskStatus(task.status, task.rejection_status, task.is_overdue)
    : { status: "assigned" as const, label: "Assigned" };
  const canSubmit = task?.status === "in_progress";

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
          Submit Work
        </AppText>
        <View style={styles.headerRight}>
          {task ? <PriorityBadge priority={task.priority} /> : null}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.contentWrap}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <LoadingOverlay
          visible={loading || (submitting && uploadProgress === null)}
          message={submitting ? "Submitting work..." : "Loading task..."}
        />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadTask();
            }}
          />
        ) : task ? (
          <>
            <ScrollView
              contentContainerStyle={styles.scroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Task Review Summary */}
              <AppCard variant="elevated" padding="lg" style={styles.card}>
                <View style={styles.topRow}>
                  <StatusBadge
                    status={displayStatus.status as WorkSphereStatus}
                    labelOverride={displayStatus.label}
                  />
                  <AppText variant="caption" color="muted" tabularNums>
                    Due {formatDueLabel(task.due_at)}
                  </AppText>
                </View>
                <AppText variant="subtitle" weight="700" color="ink">
                  {task.title}
                </AppText>
                {task.description ? (
                  <AppText variant="bodySm" color="textSecondary">
                    {task.description}
                  </AppText>
                ) : null}
              </AppCard>

              {/* Existing Attachments Review */}
              <TaskAttachmentsSection attachments={task.attachments} />

              {/* Final Work Summary Form */}
              {canSubmit ? (
                <AppCard variant="elevated" padding="lg" style={styles.card}>
                  <AppText variant="title" color="ink">
                    Final work summary
                  </AppText>
                  <AppInput
                    label="Summary of completed work *"
                    placeholder="Summarize what was completed, how requirements were met, and any important observations..."
                    value={summary}
                    onChangeText={(value) => {
                      setSummary(value);
                      if (summaryError) setSummaryError(undefined);
                      if (submitError) setSubmitError(null);
                    }}
                    multiline
                    numberOfLines={5}
                    maxLength={2000}
                    editable={!submitting}
                    error={summaryError}
                  />

                  <AttachmentPickerSection
                    attachments={selectedPhotos}
                    onChange={setSelectedPhotos}
                    disabled={submitting}
                    uploadProgress={uploadProgress}
                  />

                  {submitError ? (
                    <View style={styles.errorBox} accessibilityRole="alert">
                      <Ionicons
                        name="alert-circle-outline"
                        size={18}
                        color={colors.danger}
                      />
                      <AppText
                        variant="bodySm"
                        color="danger"
                        style={styles.flex}
                      >
                        {submitError}
                      </AppText>
                    </View>
                  ) : null}
                </AppCard>
              ) : (
                <AppCard variant="outlined" padding="lg" style={styles.card}>
                  <AppText variant="bodySm" color="muted">
                    This task cannot be submitted in its current status (
                    <AppText variant="bodySm" weight="600" color="ink">
                      {displayStatus.label}
                    </AppText>
                    ).
                  </AppText>
                </AppCard>
              )}

              {/* Previous Updates Timeline */}
              <TaskHistoryTimeline
                updates={task.updates}
                currentUserId={user?.id}
              />
            </ScrollView>

            {canSubmit ? (
              <View style={styles.footer}>
                <AppButton
                  title="Submit Task"
                  variant="primary"
                  loading={submitting}
                  disabled={submitting}
                  onPress={handleConfirmSubmit}
                  leftIcon={
                    <Ionicons
                      name="checkmark-done-outline"
                      size={18}
                      color={colors.onTeal}
                    />
                  }
                />
              </View>
            ) : null}
          </>
        ) : null}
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
  headerRight: {
    minWidth: 40,
    alignItems: "flex-end",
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
  card: {
    gap: spacing.sm + 2,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.button,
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
