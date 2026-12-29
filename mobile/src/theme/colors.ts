/**
 * WorkSphere Mobile color palette.
 * Inspired by style-referance with refined contrast and warm neutral surfaces.
 */
export const colors = {
  // Brand & Core Surfaces
  ink: "#13233F",
  inkElevated: "#1C3052",
  onInk: "#FFFFFF",
  onInkMuted: "rgba(255, 255, 255, 0.72)",
  onInkSubtle: "rgba(255, 255, 255, 0.14)",

  teal: "#0F766E",
  tealPressed: "#115E59",
  tealSoft: "#ECFDF9",
  onTeal: "#FFFFFF",

  mint: "#CCFBF1",
  mintBorder: "#99F6E4",
  onMint: "#13233F",

  // Neutrals
  canvas: "#F6F5F1",
  surface: "#FFFFFF",
  surfaceMuted: "#F1EFE9",
  line: "#E3E1DA",
  lineStrong: "#D1CEC5",
  text: "#13233F",
  textSecondary: "#3F4A5A",
  muted: "#5B6472",
  placeholder: "#8A929E",
  disabledBg: "#E9E7E1",
  disabledText: "#9AA1AC",

  // Semantic Status Colors
  success: "#166534",
  successBg: "#ECFDF3",
  successBorder: "#BBF7D0",

  warning: "#92400E",
  warningBg: "#FFFBEB",
  warningBorder: "#FDE68A",

  danger: "#B91C1C",
  dangerBg: "#FEF2F2",
  dangerBorder: "#FECACA",

  info: "#1D4ED8",
  infoBg: "#EFF6FF",
  infoBorder: "#BFDBFE",

  neutralStatus: "#475569",
  neutralStatusBg: "#F1F5F9",
  neutralStatusBorder: "#E2E8F0",

  overlay: "rgba(19, 35, 63, 0.42)",
} as const;

export type ColorToken = keyof typeof colors;
