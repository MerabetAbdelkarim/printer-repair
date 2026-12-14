import { extendTheme, type ThemeConfig } from "@chakra-ui/react";

const config: ThemeConfig = {
  initialColorMode: "light",
  useSystemColorMode: false,
};

// PrintFix brand kit (printfix.md)
const colors = {
  // Sky blue of the logo: 500 = #009FE3 (light mode), 400 = #1CB0F6 (dark mode)
  brand: {
    50: "#E6F6FD",
    100: "#BFE8F9",
    200: "#8CD6F4",
    300: "#4FC2F0",
    400: "#1CB0F6",
    500: "#009FE3",
    600: "#0088C4",
    700: "#006E9F",
    800: "#00557A",
    900: "#003B55",
  },
  // Orange of the logo, for urgent actions and highlights: 500 = #F58220, 400 = #FF9233
  accent: {
    50: "#FEF3E8",
    100: "#FDDDBF",
    200: "#FBC28E",
    300: "#FFA95C",
    400: "#FF9233",
    500: "#F58220",
    600: "#D96C10",
    700: "#B0560B",
    800: "#874208",
    900: "#5E2E05",
  },
  // Slate greys whose dark end is navy, so every existing gray.700/800/900 in dark mode becomes the
  // border, card and page colour. A step lighter than the kit's #1E3A5F / #0F2740 / #061320, which read as too dark
  gray: {
    50: "#F8FAFC",
    100: "#F1F5F9",
    200: "#E2E8F0",
    300: "#CBD5E1",
    400: "#94A3B8",
    500: "#64748B",
    600: "#475569",
    700: "#284B70",
    800: "#132F4C",
    900: "#0A1929",
  },
};

const semanticTokens = {
  colors: {
    "chakra-body-bg": { _light: "#FFFFFF", _dark: "#0A1929" },
    "chakra-body-text": { _light: "#0B2239", _dark: "#F8FAFC" },
    "chakra-border-color": { _light: "#E2E8F0", _dark: "#284B70" },
    "chakra-subtle-bg": { _light: "#F1F5F9", _dark: "#132F4C" },
    // Secondary text that stays readable: labels (muted) and hints (subtle), on white and on navy cards
    "text.muted": { _light: "gray.600", _dark: "gray.300" },
    "text.subtle": { _light: "gray.500", _dark: "gray.400" },
    "chakra-subtle-text": { _light: "#475569", _dark: "#94A3B8" },
  },
};

const shadows = {
  // A very soft lift so white cards stand apart from the white page
  card: "0 1px 2px rgba(11, 34, 57, 0.05), 0 2px 6px rgba(11, 34, 57, 0.05)",
};

const components = {
  Button: {
    variants: {
      // Chakra's dark-mode solid button is a pale 200 with dark text; the kit wants the bright colour with white text
      solid: (props: { colorScheme: string; colorMode: string }) =>
        props.colorScheme === "brand" || props.colorScheme === "accent"
          ? {
              bg: props.colorMode === "dark" ? `${props.colorScheme}.400` : `${props.colorScheme}.500`,
              color: "white",
              _hover: { bg: `${props.colorScheme}.600`, _disabled: { bg: `${props.colorScheme}.500` } },
              _active: { bg: `${props.colorScheme}.700` },
            }
          : {},
    },
  },
};

export function getTheme(direction: "rtl" | "ltr") {
  return extendTheme({
    config,
    colors,
    semanticTokens,
    shadows,
    components,
    fonts: {
      // Arabic in Cairo, English in Poppins (brand kit)
      heading: direction === "rtl" ? "'Cairo', sans-serif" : "'Poppins', system-ui, sans-serif",
      body: direction === "rtl" ? "'Cairo', sans-serif" : "'Poppins', system-ui, sans-serif",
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
