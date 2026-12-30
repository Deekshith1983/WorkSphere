import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton, AppCard, AppText } from "../../../components";
import { useAuthStore } from "../../../store/authStore";
import type { ProfileStackParamList } from "../../../navigation/navigationTypes";
import { colors, radius, sizes, spacing } from "../../../theme";

type Props = NativeStackScreenProps<ProfileStackParamList, "Settings">;

export function SettingsScreen({ navigation }: Props) {
  const logout = useAuthStore((s) => s.logout);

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
          Settings
        </AppText>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <AppCard variant="elevated" padding="sm">
          <Pressable
            onPress={() => navigation.navigate("ChangePassword")}
            style={({ pressed }) => [
              styles.row,
              pressed ? styles.rowPressed : undefined,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Change Password"
          >
            <View style={styles.iconBox}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color={colors.teal}
              />
            </View>
            <View style={styles.flex}>
              <AppText variant="bodySm" weight="600" color="ink">
                Change Password
              </AppText>
              <AppText variant="caption" color="muted">
                Update your account password
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        </AppCard>

        <AppButton
          title="Log out"
          variant="danger"
          onPress={() => {
            void logout();
          }}
          leftIcon={
            <Ionicons
              name="log-out-outline"
              size={18}
              color={colors.onInk}
            />
          }
        />
      </ScrollView>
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
  scroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xl,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.button,
  },
  rowPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.button,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  flex: {
    flex: 1,
    gap: 2,
  },
});
