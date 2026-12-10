import { Box, Button, HStack, Text, useColorModeValue } from "@chakra-ui/react";
import { FiRefreshCw } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useRegisterSW } from "virtual:pwa-register/react";
import { useConnectionStatus } from "../connection/connectionStatus";
import { CONNECTION_BANNER_HEIGHT } from "../connection/ConnectionBanner";
import { BOTTOM_NAV_SPACE } from "../components/BottomNav";

// Installed apps stay open for days: check for a new deployment every hour, not only on reload
const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Registers the service worker and, when a new version has been deployed, asks the user to reload.
 * The new version is never forced, so nobody loses a form they are filling in.
 */
export function PwaUpdatePrompt() {
  const { t } = useTranslation();
  const bg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.600");
  // Sit above the connection banner when it is visible
  const bannerVisible = useConnectionStatus().status !== "online";

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      setInterval(() => {
        if (navigator.onLine) registration.update().catch(() => {});
      }, UPDATE_CHECK_INTERVAL_MS);
    },
  });

  if (!needRefresh) return null;

  return (
    <Box
      role="status"
      position="fixed"
      zIndex="toast"
      // Above the connection strip and the phone's bottom bar (the bar already includes the home-indicator area)
      bottom={`calc(16px + ${bannerVisible ? CONNECTION_BANNER_HEIGHT : "0px"} + max(${BOTTOM_NAV_SPACE}, env(safe-area-inset-bottom, 0px)))`}
      insetInlineEnd={4}
      insetInlineStart={{ base: 4, sm: "auto" }}
      maxW={{ sm: "sm" }}
      bg={bg}
      border="1px"
      borderColor={borderColor}
      borderRadius="lg"
      boxShadow="lg"
      p={4}
    >
      <Text fontWeight="medium" mb={3}>
        {t("pwa.updateAvailable")}
      </Text>
      <HStack justify="flex-end" spacing={2}>
        <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>
          {t("pwa.later")}
        </Button>
        <Button size="sm" colorScheme="brand" leftIcon={<FiRefreshCw />} onClick={() => updateServiceWorker(true)}>
          {t("pwa.reload")}
        </Button>
      </HStack>
    </Box>
  );
}
