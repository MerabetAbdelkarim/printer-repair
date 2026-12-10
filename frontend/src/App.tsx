import { ChakraProvider, ColorModeScript } from "@chakra-ui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getTheme } from "./theme";
import { AuthProvider } from "./context/AuthContext";
import { router } from "./routes";
import { PwaUpdatePrompt } from "./pwa/PwaUpdatePrompt";
import { ConnectionBanner } from "./connection/ConnectionBanner";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      // Run even when the browser reports no network: reads are then answered from the on-device
      // copy (offline/), instead of React Query pausing them
      networkMode: "always",
    },
    mutations: {
      // Never hold a change and send it later without the user knowing: fail at once instead
      networkMode: "always",
    },
  },
});

export function App() {
  const { i18n } = useTranslation();
  const dir = i18n.language === "ar" ? "rtl" : "ltr";
  const theme = getTheme(dir);

  return (
    // Toasts at the top: the bottom of the screen belongs to the navigation bar on phones
    <ChakraProvider theme={theme} toastOptions={{ defaultOptions: { position: "top" } }}>
      <ColorModeScript initialColorMode={theme.config?.initialColorMode} />
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
          <PwaUpdatePrompt />
          <ConnectionBanner />
        </AuthProvider>
      </QueryClientProvider>
    </ChakraProvider>
  );
}
