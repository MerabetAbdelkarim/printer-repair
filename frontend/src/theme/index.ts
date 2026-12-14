import { extendTheme, type ThemeConfig } from "@chakra-ui/react";

const config: ThemeConfig = {
  initialColorMode: "light",
  useSystemColorMode: false,
};

const colors = {
  brand: {
    50: "#eef2ff",
    100: "#e0e7ff",
    200: "#c7d2fe",
    300: "#a5b4fc",
    400: "#818cf8",
    500: "#6366f1",
    600: "#4f46e5",
    700: "#4338ca",
    800: "#3730a3",
    900: "#312e81",
  },
};

export function getTheme(direction: "rtl" | "ltr") {
  return extendTheme({
    config,
    colors,
    fonts: {
      heading: direction === "rtl" ? "'Cairo', sans-serif" : "system-ui, sans-serif",
      body: direction === "rtl" ? "'Cairo', sans-serif" : "system-ui, sans-serif",
    },
    direction,
    styles: {
      global: {
        // iPhone Safari zooms into any field whose text is under 16px and does not zoom back out
        "@media (max-width: 767px)": {
          "input, select, textarea": { fontSize: "16px !important" },
        },
      },
    },
  });
}

export const theme = getTheme("rtl");
