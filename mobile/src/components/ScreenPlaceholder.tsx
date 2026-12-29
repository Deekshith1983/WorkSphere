import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, spacing } from "../theme";
import { AppButton } from "./AppButton";
import { AppCard } from "./AppCard";
import { AppHeader } from "./AppHeader";
import { AppText } from "./AppText";

export interface PlaceholderAction {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline";
}

export interface ScreenPlaceholderProps {
  title: string;
  subtitle?: string;
  description: string;
  onBack?: () => void;
  showNotifications?: boolean;
  actions?: PlaceholderAction[];
}

export function ScreenPlaceholder({
  title,
  subtitle,
  description,
  onBack,
  showNotifications = false,
  actions = [],
}: ScreenPlaceholderProps) {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        title={title}
        subtitle={subtitle}
        onBack={onBack}
        showNotifications={showNotifications}
      />
      <View style={styles.body}>
        <AppCard variant="elevated" padding="xl">
          <AppText variant="title" color="text">
            {title}
          </AppText>
          <AppText variant="bodySm" color="muted" style={styles.desc}>
            {description}
          </AppText>
          {actions.map((action, index) => (
            <View key={action.title} style={index === 0 ? styles.firstBtn : styles.nextBtn}>
              <AppButton
                title={action.title}
                onPress={action.onPress}
                variant={action.variant ?? (index === 0 ? "primary" : "outline")}
                size="sm"
              />
            </View>
          ))}
        </AppCard>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  body: {
    flex: 1,
    padding: spacing.lg,
  },
  desc: {
    marginTop: spacing.xs + 2,
  },
  firstBtn: {
    marginTop: spacing.xl,
  },
  nextBtn: {
    marginTop: spacing.sm + 2,
  },
});
