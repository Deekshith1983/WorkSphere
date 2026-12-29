import { ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton, AppCard, AppHeader, AppText } from "../../../components";
import type { ProfileStackParamList } from "../../../navigation/navigationTypes";
import { useAuthStore } from "../../../store/authStore";
import { colors, radius, sizes, spacing } from "../../../theme";

type Props = NativeStackScreenProps<ProfileStackParamList, "Profile">;

function DetailRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !last ? styles.detailBorder : undefined]}>
      <AppText variant="bodySm" color="muted">
        {label}
      </AppText>
      <AppText variant="bodySm" weight="600" color="text" tabularNums>
        {value}
      </AppText>
    </View>
  );
}

export function ProfileScreen({ navigation }: Props) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);

  const employeeCode = user?.employee_code ?? "—";
  const designation = user?.designation ?? "Employee";
  const fullName = user?.name ?? "WorkSphere Employee";
  const initials = user?.initials ?? "WS";
  const phone = user?.phone ?? "Not set";
  const email = user?.email ?? "—";
  const statusLabel = user?.is_active === false ? "Inactive" : "Active";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        subtitle={`Employee ID · ${employeeCode}`}
        title="Profile"
        showNotifications
        unreadCount={2}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Ink Identity Card (initials fallback when no profile photo) */}
        <AppCard variant="hero" padding="xl">
            <View style={styles.identityRow}>
              <View style={styles.avatar}>
                <AppText variant="h2" color="onInk">
                  {initials}
                </AppText>
              </View>
              <View style={styles.identityText}>
                <AppText variant="h2" color="onInk">
                  {fullName}
                </AppText>
                <AppText variant="bodySm" color="onInkMuted">
                  {designation}
                </AppText>
                <View style={styles.activeRow}>
                  <View style={styles.activeDot} />
                  <AppText variant="caption" color="mint">
                    {statusLabel}
                  </AppText>
                </View>
              </View>
            </View>
          </AppCard>

        {/* Job Details */}
        <AppCard variant="elevated" padding="lg">
            <AppText variant="title" color="text" style={styles.cardHeading}>
              Job details
            </AppText>
            <DetailRow label="Employee code" value={employeeCode} />
            <DetailRow label="Designation" value={designation} />
            <DetailRow label="Account status" value={statusLabel} last />
          </AppCard>

        {/* Personal & Contact */}
        <AppCard variant="elevated" padding="lg">
            <View style={styles.cardHeaderRow}>
              <AppText variant="title" color="text">
                Personal & contact
              </AppText>
              <AppButton
                title="Edit"
                variant="ghost"
                size="sm"
                fullWidth={false}
                onPress={() => navigation.navigate("EditProfile")}
                leftIcon={
                  <Ionicons
                    name="create-outline"
                    size={16}
                    color={colors.teal}
                  />
                }
              />
            </View>
            <DetailRow label="Phone" value={phone} />
            <DetailRow label="Email" value={email} last />
          </AppCard>

        {/* Account Actions */}
        <AppCard variant="elevated" padding="lg" style={styles.actionsCard}>
            <AppButton
              title="Settings & Password"
              variant="outline"
              onPress={() => navigation.navigate("Settings")}
              leftIcon={
                <Ionicons
                  name="settings-outline"
                  size={sizes.iconSm + 2}
                  color={colors.ink}
                />
              }
            />
            <View style={styles.logoutGap}>
              <AppButton
                title="Log out"
                variant="danger"
                loading={isSubmitting}
                disabled={isSubmitting}
                onPress={() => {
                  void logout();
                }}
                leftIcon={
                  <Ionicons
                    name="log-out-outline"
                    size={sizes.iconSm + 2}
                    color={colors.onInk}
                  />
                }
              />
            </View>
          </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["3xl"],
    gap: spacing.lg,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  avatar: {
    width: sizes.avatarLg,
    height: sizes.avatarLg,
    borderRadius: radius.full,
    backgroundColor: colors.teal,
    borderWidth: 2,
    borderColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  activeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: radius.full,
    backgroundColor: colors.mint,
  },
  cardHeading: {
    marginBottom: spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  detailBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  actionsCard: {
    gap: spacing.sm,
  },
  logoutGap: {
    marginTop: spacing.xs,
  },
});
