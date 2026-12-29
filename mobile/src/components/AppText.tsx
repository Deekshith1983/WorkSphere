import { Text, type TextProps, type TextStyle } from "react-native";

import {
  colors,
  typography,
  type ColorToken,
  type TypographyVariant,
} from "../theme";

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorToken;
  align?: TextStyle["textAlign"];
  tabularNums?: boolean;
  weight?: TextStyle["fontWeight"];
}

export function AppText({
  variant = "body",
  color = "text",
  align,
  tabularNums = false,
  weight,
  style,
  children,
  ...rest
}: AppTextProps) {
  return (
    <Text
      style={[
        typography[variant],
        { color: colors[color] },
        align ? { textAlign: align } : undefined,
        weight ? { fontWeight: weight } : undefined,
        tabularNums ? { fontVariant: ["tabular-nums"] } : undefined,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
