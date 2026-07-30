import { View, type ViewProps } from "react-native";

import { useTheme } from "@/theme/tokens";

export type ThemedViewProps = ViewProps & {
  background?: "bg" | "surface" | "transparent";
};

export function ThemedView({ style, background = "surface", ...rest }: ThemedViewProps) {
  const theme = useTheme();
  const backgroundColor = background === "transparent" ? "transparent" : theme[background];

  return <View style={[{ backgroundColor }, style]} {...rest} />;
}
