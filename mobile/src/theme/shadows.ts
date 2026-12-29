import { Platform, type ViewStyle } from "react-native";

export const shadows: Record<"none" | "card" | "hero" | "floating", ViewStyle> = {
  none: {},
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#13233F",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }),
  hero: Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#13233F",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.16,
      shadowRadius: 20,
    },
    android: {
      elevation: 6,
    },
    default: {},
  }),
  floating: Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#13233F",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
    },
    android: {
      elevation: 8,
    },
    default: {},
  }),
};
