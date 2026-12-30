import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton, AppCard, AppHeader, AppText } from "../../../components";
import { ENV } from "../../../config/env";
import type { ProfileStackParamList } from "../../../navigation/navigationTypes";
import { employeeService } from "../../../services/employeeService";
import { tokenStorage } from "../../../services/tokenStorage";
import { useAuthStore } from "../../../store/authStore";
import { colors, radius, sizes, spacing } from "../../../theme";

type Props = NativeStackScreenProps<ProfileStackParamList, "Profile">;

function buildAbsoluteUrl(relativeUrl: string): string {
  if (relativeUrl.startsWith("http")) return relativeUrl;
  const origin = ENV.API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  return `${origin}${relativeUrl.startsWith("/") ? "" : "/"}${relativeUrl}`;
}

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
      <AppText
        variant="bodySm"
        weight="600"
        color="text"
        tabularNums
        numberOfLines={1}
        style={styles.detailValue}
      >
        {value}
      </AppText>
    </View>
  );
}

export function ProfileScreen({ navigation }: Props) {
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const logout = useAuthStore((s) => s.logout);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);

  const [refreshing, setRefreshing] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photoVersion, setPhotoVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void tokenStorage.getAccessToken().then((t) => {
      if (active) setToken(t);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const loadProfile = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      try {
        const res = await employeeService.getMe();
        updateUser(res.data);
        setPhotoFailed(false);
        setPhotoVersion((v) => v + 1);
      } catch {
        // Keep displaying current authenticated profile on transient failures
      } finally {
        if (isRefresh) setRefreshing(false);
      }
    },
    [updateUser],
  );

  useFocusEffect(
    useCallback(() => {
      void loadProfile(false);
    }, [loadProfile]),
  );

  const handleLogoutPress = () => {
    Alert.alert("Log out", "Are you sure you want to log out of WorkSphere?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: () => {
          void logout();
        },
      },
    ]);
  };

  const employeeCode = user?.employee_code ?? "—";
  const designation = user?.designation ?? "Employee";
  const fullName = user?.name ?? "WorkSphere Employee";
  const initials = user?.initials ?? "WS";
  const phone = user?.phone ?? "Not set";
  const email = user?.email ?? "—";
  const roleLabel =
    user?.role === "admin"
      ? "Admin"
      : user?.role === "employee"
        ? "Employee"
        : "—";
  const statusLabel = user?.is_active === false ? "Inactive" : "Active";

  const photoUrl =
    user?.profile_photo_url && token && !photoFailed
      ? `${buildAbsoluteUrl(user.profile_photo_url)}?v=${photoVersion}`
      : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        subtitle={`Employee ID · ${employeeCode}`}
        title="Profile"
        showNotifications
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void loadProfile(true);
            }}
            tintColor={colors.teal}
            colors={[colors.teal]}
          />
        }
      >
        {/* Ink Identity Card */}
        <AppCard variant="hero" padding="xl">
          <View style={styles.identityRow}>
            <View style={styles.avatar}>
              {photoUrl ? (
                <Image
                  key={photoUrl}
                  source={{
                    uri: photoUrl,
                    headers: { Authorization: `Bearer ${token}` },
                  }}
                  style={styles.avatarImage}
                  onError={() => setPhotoFailed(true)}
                />
              ) : (
                <AppText variant="h2" color="onInk">
                  {initials}
                </AppText>
              )}
            </View>
            <View style={styles.identityText}>
              <AppText variant="h2" color="onInk" numberOfLines={2}>
                {fullName}
              </AppText>
              <AppText variant="bodySm" color="onInkMuted">
                {designation}
              </AppText>
              <View style={styles.activeRow}>
                <View
                  style={[
                    styles.activeDot,
                    user?.is_active === false
                      ? { backgroundColor: colors.danger }
                      : undefined,
                  ]}
                />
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
          <DetailRow label="Employee ID" value={employeeCode} />
          <DetailRow label="Designation" value={designation} />
          <DetailRow label="Role" value={roleLabel} />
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
                <Ionicons name="create-outline" size={16} color={colors.teal} />
              }
            />
          </View>
          <DetailRow label="Full name" value={fullName} />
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
              style={{
                marginTop: 10,
              }}
              onPress={handleLogoutPress}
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
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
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
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  detailBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  detailValue: {
    flexShrink: 1,
    textAlign: "right",
  },
  actionsCard: {
    gap: spacing.sm,
  },
  logoutGap: {
    marginTop: spacing.xs,
  },
});
