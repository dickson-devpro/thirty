import { Text, type TextProps } from "react-native";

import { type, useTheme } from "@/theme/tokens";

export type ThemedTextVariant = keyof typeof type;

export type ThemedTextProps = TextProps & {
  variant?: ThemedTextVariant;
  color?: string;
};

const MUTED_VARIANTS: ThemedTextVariant[] = ["meta"];

export function ThemedText({ style, variant = "body", color, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const defaultColor = MUTED_VARIANTS.includes(variant) ? theme.muted : theme.ink;

  return <Text style={[{ color: color ?? defaultColor }, type[variant], style]} {...rest} />;
}
