import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius, sizes, spacing, typography } from "../theme";
import { AppText } from "./AppText";

export interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isPassword?: boolean;
  containerStyle?: ViewStyle;
}

export function AppInput({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  isPassword = false,
  editable = true,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...rest
}: AppInputProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  const borderColor = error
    ? colors.danger
    : focused
      ? colors.teal
      : colors.lineStrong;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <AppText variant="bodySm" weight="600" color="textSecondary" style={styles.label}>
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.field,
          {
            borderColor,
            backgroundColor: editable ? colors.surface : colors.surfaceMuted,
          },
          focused && !error ? styles.fieldFocused : undefined,
        ]}
      >
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}

        <TextInput
          editable={editable}
          secureTextEntry={isPassword ? hidden : rest.secureTextEntry}
          placeholderTextColor={colors.placeholder}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            typography.body,
            styles.input,
            { color: editable ? colors.text : colors.muted },
            rest.multiline ? styles.multiline : undefined,
            style,
          ]}
          {...rest}
        />

        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
            style={styles.rightIcon}
          >
            <Ionicons
              name={hidden ? "eye-outline" : "eye-off-outline"}
              size={sizes.iconMd}
              color={colors.muted}
            />
          </Pressable>
        ) : rightIcon ? (
          <View style={styles.rightIcon}>{rightIcon}</View>
        ) : null}
      </View>

      {error ? (
        <AppText variant="caption" color="danger" style={styles.feedback}>
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color="muted" style={styles.feedback}>
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
  },
  label: {
    marginBottom: spacing.xs + 2,
  },
  field: {
    minHeight: sizes.inputHeight,
    borderWidth: 1,
    borderRadius: radius.input,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md + 2,
  },
  fieldFocused: {
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
    paddingVertical: spacing.md,
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  leftIcon: {
    marginRight: spacing.sm + 2,
  },
  rightIcon: {
    marginLeft: spacing.sm,
  },
  feedback: {
    marginTop: spacing.xs + 2,
  },
});
