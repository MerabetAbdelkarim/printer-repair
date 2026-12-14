import { useEffect } from "react";
import { Box } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { onConnectionRestored, useConnectionStatus } from "./connectionStatus";

const CONNECTION_BANNER_HEIGHT = "4px";

// Moving highlight on the orange strip: the app is still trying to reach the server
const shimmer = keyframes`
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
`;

/**
 * Thin colored strip along the top edge of every page (login included), no text:
 * red = no internet, orange (animated) = server not answering yet, green = connected again (3 s).
 * The status is still announced to screen readers through aria-label.
 */
export function ConnectionBanner() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { status } = useConnectionStatus();

  // Reload the page's data once the server answers again
  useEffect(() => onConnectionRestored(() => void queryClient.invalidateQueries()), [queryClient]);

  if (status === "online") return null;

  const look = {
    offline: { bg: "red.500", label: t("conn.offline") },
    connecting: { bg: "orange.400", label: t("conn.waking") },
    restored: { bg: "green.500", label: t("conn.restored") },
  }[status];

  return (
    <Box
      role={status === "restored" ? "status" : "alert"}
      aria-label={look.label}
      title={look.label}
      position="fixed"
      insetInline={0}
      // Top edge of the screen, below the phone's notch: at the bottom it ran through the intake button
      top="env(safe-area-inset-top, 0px)"
      zIndex="banner"
      h={CONNECTION_BANNER_HEIGHT}
      bg={look.bg}
      {...(status === "connecting" && {
        bgImage: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.6) 50%, transparent 100%)",
        bgSize: "50% 100%",
        bgRepeat: "no-repeat",
        animation: `${shimmer} 1.6s linear infinite`,
        sx: { "@media (prefers-reduced-motion: reduce)": { animation: "none" } },
      })}
    />
  );
}
