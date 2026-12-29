import { colors } from "./colors";
import { shadows } from "./shadows";
import { radius, sizes, spacing } from "./spacing";
import { fontWeights, typography } from "./typography";

export const theme = {
  colors,
  typography,
  fontWeights,
  spacing,
  radius,
  sizes,
  shadows,
} as const;

export type Theme = typeof theme;
export {
  colors,
  shadows,
  radius,
  sizes,
  spacing,
  fontWeights,
  typography,
};
export type { ColorToken } from "./colors";
export type { TypographyVariant } from "./typography";
