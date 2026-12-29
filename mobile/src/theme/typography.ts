import type { TextStyle } from "react-native";

export const fontWeights = {
  regular: "400" as TextStyle["fontWeight"],
  medium: "500" as TextStyle["fontWeight"],
  semibold: "600" as TextStyle["fontWeight"],
  bold: "700" as TextStyle["fontWeight"],
};

export const typography = {
  display: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.6,
    fontWeight: fontWeights.bold,
  },
  h1: {
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.4,
    fontWeight: fontWeights.bold,
  },
  h2: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.25,
    fontWeight: fontWeights.semibold,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.1,
    fontWeight: fontWeights.semibold,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: 0,
    fontWeight: fontWeights.medium,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
    fontWeight: fontWeights.regular,
  },
  bodySm: {
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: 0,
    fontWeight: fontWeights.regular,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    fontWeight: fontWeights.semibold,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.1,
    fontWeight: fontWeights.medium,
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
