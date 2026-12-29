import { useCallback, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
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

type Props = NativeStackScreenProps<TasksStackParamList, "TaskProgress">;

export function TaskProgressScreen({ navigation, route }: Props) {
  const { taskId } = route.params;
  const user = useAuthStore((s) => s.user);

  const [task, setTask] = useState<TaskDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | undefined>();
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedAttachment[]>(
    [],
  );
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadTask = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await taskService.getTaskDetails(taskId);
        setTask(res.data);
      } catch (err) {
        setError(
          isApiError(err) ? err.message : "Unable to load task progress.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [taskId],
  );

  useFocusEffect(
    useCallback(() => {
      void loadTask(false);
    }, [loadTask]),
  );

  const handleStartTask = async () => {
    if (!task) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await taskService.startTask(task.id);
      await loadTask(true);
      Alert.alert(
        "Task started",
        "You can now record progress updates and photos.",
      );
    } catch (err) {
      setSubmitError(
        isApiError(err) ? err.message : "Unable to start this task.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitProgress = async () => {
    if (!task) return;
    const trimmedNote = note.trim();
    const hasPhotos = selectedPhotos.length > 0;

    if (!trimmedNote && !hasPhotos) {
      setNoteError("Add a progress note or attach at least one photo.");
      return;
    }

    if (trimmedNote.length > 2000) {
      setNoteError("Progress note must be under 2000 characters.");
      return;
    }

    setNoteError(undefined);
    setSubmitError(null);
    setSubmitting(true);

    let noteSaved = false;

    try {
      if (trimmedNote) {
        await taskService.addProgressUpdate(task.id, trimmedNote);
        noteSaved = true;
        setNote("");
      }

      if (hasPhotos) {
        setUploadProgress(0);
        await taskService.uploadAttachments(
          task.id,
          selectedPhotos.map((p) => ({
            uri: p.uri,
            name: p.name,
            mimeType: p.mimeType,
          })),
          (percent) => setUploadProgress(percent),
        );
        setSelectedPhotos([]);
      }

      await loadTask(true);
      Alert.alert(
        "Update saved",
        noteSaved && hasPhotos
          ? "Your progress note and photos were uploaded."
          : hasPhotos
            ? "Your photos were uploaded successfully."
            : "Your progress update has been recorded.",
      );
    } catch (err) {
      const msg = isApiError(err)
        ? err.message
        : "Upload failed. Please check your connection and retry.";
      setSubmitError(
        noteSaved
          ? `Progress note was saved, but photo upload failed: ${msg}`
          : msg,
      );
      if (noteSaved) {
        await loadTask(true);
      }
    } finally {
      setUploadProgress(null);
      setSubmitting(false);
    }
  };

  const displayStatus = task
    ? getDisplayTaskStatus(task.status, task.rejection_status, task.is_overdue)
    : { status: "assigned" as const, label: "Assigned" };

  const canStart = task?.status === "accepted";
  const canUpdate = task?.status === "in_progress";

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
          Task Progress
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
          visible={
            (loading && !refreshing) || (submitting && uploadProgress === null)
          }
          message={
            submitting ? "Saving progress..." : "Loading task progress..."
          }
        />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadTask(false);
            }}
          />
        ) : task ? (
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  void loadTask(true);
                }}
                tintColor={colors.teal}
                colors={[colors.teal]}
              />
            }
          >
            {/* Compact Task Summary */}
            <AppCard variant="elevated" padding="lg" style={styles.summaryCard}>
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
            </AppCard>

            {/* Start Task prompt if accepted */}
            {canStart ? (
              <AppCard
                variant="outlined"
                padding="lg"
                style={styles.noticeCard}
              >
                <AppText variant="bodySm" color="textSecondary">
                  Start this task to begin recording progress notes and photo
                  updates.
                </AppText>
                <AppButton
                  title="Start Task"
                  variant="primary"
                  loading={submitting}
                  disabled={submitting}
                  onPress={() => {
                    void handleStartTask();
                  }}
                  leftIcon={
                    <Ionicons
                      name="play-outline"
                      size={18}
                      color={colors.onTeal}
                    />
                  }
                />
              </AppCard>
            ) : null}

            {/* Progress Form (only while in_progress) */}
            {canUpdate ? (
              <AppCard variant="elevated" padding="lg" style={styles.formCard}>
                <AppText variant="title" color="ink">
                  Add progress update
                </AppText>

                <AppInput
                  label="Work notes"
                  placeholder="Describe what's completed, current progress, any blockers, and what remains..."
                  value={note}
                  onChangeText={(value) => {
                    setNote(value);
                    if (noteError) setNoteError(undefined);
                    if (submitError) setSubmitError(null);
                  }}
                  multiline
                  numberOfLines={4}
                  maxLength={2000}
                  editable={!submitting}
                  error={noteError}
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

                <AppButton
                  title="Submit Update"
                  variant="primary"
                  loading={submitting}
                  disabled={submitting}
                  style={{
                    marginTop: 10,
                  }}
                  onPress={() => {
                    void handleSubmitProgress();
                  }}
                  leftIcon={
                    <Ionicons
                      name="send-outline"
                      size={16}
                      color={colors.onTeal}
                    />
                  }
                />

                
              </AppCard>
            ) : !canStart ? (
              <AppCard
                variant="outlined"
                padding="lg"
                style={styles.noticeCard}
              >
                <AppText variant="bodySm" color="muted">
                  Progress updates are only allowed while a task is{" "}
                  <AppText variant="bodySm" weight="600" color="ink">
                    In Progress
                  </AppText>
                  .
                </AppText>
              </AppCard>
            ) : null}

            {/* Uploaded Attachments */}
            <TaskAttachmentsSection attachments={task.attachments} />

            {/* Chronological History */}
            <TaskHistoryTimeline
              updates={task.updates}
              currentUserId={user?.id}
            />
          </ScrollView>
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
    paddingBottom: spacing["3xl"],
    gap: spacing.lg,
  },
  summaryCard: {
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  noticeCard: {
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  formCard: {
    gap: spacing.md,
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
});
