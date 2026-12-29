/**
 * Consistent 4pt spacing scale, radii, and standard component dimensions.
 */
export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
} as const;

export const radius = {
  xs: 6,
  input: 10,
  button: 12,
  card: 16,
  sheet: 24,
  full: 9999,
} as const;

export const sizes = {
  touchTarget: 48,
  buttonHeight: 50,
  buttonHeightSm: 40,
  inputHeight: 50,
  iconSm: 16,
  iconMd: 20,
  iconLg: 24,
  avatarSm: 36,
  avatarMd: 44,
  avatarLg: 76,
  headerHeight: 56,
  tabBarHeight: 68,
} as const;
