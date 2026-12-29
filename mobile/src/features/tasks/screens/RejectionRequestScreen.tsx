import { useState } from "react";
import {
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

import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
  PriorityBadge,
} from "../../../components";
import type { TasksStackParamList } from "../../../navigation/navigationTypes";
import { isApiError } from "../../../services/apiError";
import { taskService } from "../../../services/taskService";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatDueLabel } from "../../../utils/dateUtils";

type Props = NativeStackScreenProps<TasksStackParamList, "RejectionRequest">;

function friendlyRejectionError(err: unknown): string {
  if (!isApiError(err)) {
    return "Unable to submit rejection request right now. Please try again.";
  }
  switch (err.code) {
    case "HIGH_PRIORITY_NOT_REJECTABLE":
      return "High-priority tasks cannot be rejected.";
    case "REJECTION_LIMIT_REACHED":
      return "You have already used your 1 Admin-approved rejection for this calendar month.";
    case "REJECTION_ALREADY_PENDING":
      return "A rejection request is already pending Admin review for this task.";
    case "REJECTION_ALREADY_DENIED":
      return "Your rejection request for this task was already denied by Admin. You cannot reject it again.";
    case "INVALID_TASK_STATUS":
      return "This task is no longer eligible for rejection because its status has changed.";
    case "FORBIDDEN":
      return "This task is no longer assigned to you.";
    default:
      return err.message;
  }
}

export function RejectionRequestScreen({ navigation, route }: Props) {
  const {
    taskId,
    title,
    priority,
    dueAt,
    approvedThisMonth,
    maxPerMonth = 1,
  } = route.params;

  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setFieldError("Please provide a clear reason (at least 5 characters).");
      return;
    }

    setFieldError(undefined);
    setSubmitError(null);
    setSubmitting(true);

    try {
      await taskService.requestRejection(taskId, trimmed);
      navigation.goBack();
    } catch (err) {
      setSubmitError(friendlyRejectionError(err));
    } finally {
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
          Request Rejection
        </AppText>
        <View style={styles.spacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Task Summary Card */}
          <AppCard variant="elevated" padding="lg" style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <AppText variant="caption" color="muted" tabularNums>
                Task #{taskId}
              </AppText>
              {priority ? <PriorityBadge priority={priority} /> : null}
            </View>
            <AppText variant="subtitle" weight="700" color="ink">
              {title ?? `Task #${taskId}`}
            </AppText>
            {dueAt ? (
              <View style={styles.dueRow}>
                <Ionicons
                  name="time-outline"
                  size={14}
                  color={colors.muted}
                />
                <AppText variant="caption" color="muted" tabularNums>
                  Due {formatDueLabel(dueAt)}
                </AppText>
              </View>
            ) : null}
          </AppCard>

          {/* Policy Notice */}
          <View style={styles.noticeBox}>
            <Ionicons
              name="information-circle-outline"
              size={20}
              color={colors.warning}
            />
            <AppText variant="bodySm" color="textSecondary" style={styles.flex}>
              Submitting this request moves the task to{" "}
              <AppText variant="bodySm" weight="700" color="ink">
                Rejection Review
              </AppText>
              . You remain responsible until Admin decides.
              {typeof approvedThisMonth === "number"
                ? ` Monthly quota used: ${approvedThisMonth}/${maxPerMonth}.`
                : ` Maximum ${maxPerMonth} Admin-approved rejection per calendar month.`}
            </AppText>
          </View>

          {/* Mandatory Reason Field */}
          <AppCard variant="elevated" padding="lg">
            <AppInput
              label="Rejection reason *"
              placeholder="e.g., Unable to complete within deadline due to existing workload commitments..."
              value={reason}
              onChangeText={(value) => {
                setReason(value);
                if (fieldError) setFieldError(undefined);
                if (submitError) setSubmitError(null);
              }}
              multiline
              numberOfLines={4}
              maxLength={1000}
              error={fieldError}
              helperText="Be specific — Admin will review your reason before deciding."
            />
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
            title="Submit Request"
            variant="danger"
            loading={submitting}
            disabled={submitting}
            onPress={() => {
              void handleSubmit();
            }}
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
  flex: {
    flex: 1,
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
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["2xl"],
    gap: spacing.lg,
  },
  summaryCard: {
    gap: spacing.xs + 2,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 2,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: radius.card,
    padding: spacing.md,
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
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
