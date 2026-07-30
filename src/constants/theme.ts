// Mirrors the React Native Theme object — same token names, same values
// Used directly in component inline styles and CSS variables in index.css

export const Theme = {
  light: {
    background: "#F5F5F7",
    surface: "#FFFFFF",
    border: "#E5E5EA",
    textPrimary: "#1C1C1E",
    textSecondary: "#8E8E93",
    primary: "#007AFF",
    error: "#FF3B30",
  },
  dark: {
    background: "#0D1117",
    surface: "#161B22",
    border: "#30363D",
    textPrimary: "#E6EDF3",
    textSecondary: "#8B949E",
    primary: "#58A6FF",
    error: "#FF453A",
  },
  sensors: {
    pm25: "#34C759",      // green — good AQI
    temp: "#FF6B35",      // orange-red
    humidity: "#5AC8FA",  // light blue
    ledActive: "#FFD60A", // yellow — bulb active
    ionizer: "#5E5CE6",   // purple
  },
  spacing: {
    s: 8,
    m: 16,
    l: 24,
  },
  borderRadius: {
    card: 16,
    button: 12,
    round: 999,
  },
};

// Detect OS preference — used like useColorScheme in RN
export const getColorScheme = (): "light" | "dark" => {
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
};