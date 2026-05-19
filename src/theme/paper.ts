import { Platform } from "react-native";
import { MD3LightTheme } from "react-native-paper";

const appFont = Platform.select({
  ios: "Avenir Next",
  android: "sans-serif",
  web: "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
  default: "System"
});

const fonts = Object.fromEntries(
  Object.entries(MD3LightTheme.fonts).map(([variant, config]) => [
    variant,
    {
      ...config,
      fontFamily: appFont
    }
  ])
);

export const paperTheme = {
  ...MD3LightTheme,
  fonts,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#050505",
    onPrimary: "#ffffff",
    primaryContainer: "#050505",
    onPrimaryContainer: "#ffffff",
    secondary: "#050505",
    onSecondary: "#ffffff",
    secondaryContainer: "#f1f1f1",
    onSecondaryContainer: "#050505",
    background: "#ffffff",
    onBackground: "#050505",
    surface: "#ffffff",
    onSurface: "#050505",
    surfaceVariant: "#f4f4f4",
    onSurfaceVariant: "#616161",
    outline: "#d8d8d8",
    outlineVariant: "#ececec",
    error: "#b42318"
  },
  roundness: 8
};
