import { useEffect, useState } from "react";
import { Button, Flex, Spinner, Text } from "@chakra-ui/react";
import { FiCheckCircle, FiRefreshCw, FiWifiOff } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { checkServer, onConnectionRestored, useConnectionStatus } from "./connectionStatus";

// A sleeping server is normally awake within a minute; past this, say it is unreachable instead
const UNREACHABLE_AFTER_S = 90;

export const CONNECTION_BANNER_HEIGHT = "44px";

/** Thin bar at the bottom of every page (login included) explaining connection problems. */
export function ConnectionBanner() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { status, problemSince } = useConnectionStatus();
  const [now, setNow] = useState(() => Date.now());

  // Reload the page's data once the server answers again
  useEffect(() => onConnectionRestored(() => void queryClient.invalidateQueries()), [queryClient]);

  // Tick the elapsed-time counter only while there is a problem
  useEffect(() => {
    if (!problemSince) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [problemSince]);

  if (status === "online") return null;

  const elapsed = problemSince ? Math.max(0, Math.floor((now - problemSince) / 1000)) : 0;
  const unreachable = status === "connecting" && elapsed >= UNREACHABLE_AFTER_S;

  const look = {
    offline: { bg: "red.600", icon: <FiWifiOff />, text: t("conn.offline") },
    connecting: unreachable
      ? { bg: "orange.600", icon: <FiWifiOff />, text: t("conn.unreachable") }
      : { bg: "orange.500", icon: <Spinner size="sm" label="" />, text: t("conn.waking") },
    restored: { bg: "green.600", icon: <FiCheckCircle />, text: t("conn.restored") },
  }[status];

  return (
    <Flex
      role={status === "restored" ? "status" : "alert"}
      aria-live="polite"
      position="fixed"
      insetInline={0}
      bottom={0}
      zIndex="banner"
      bg={look.bg}
      color="white"
      minH={CONNECTION_BANNER_HEIGHT}
      px={4}
      pt={2}
      pb="calc(8px + env(safe-area-inset-bottom, 0px))"
      align="center"
      justify="center"
      gap={3}
      fontSize="sm"
      boxShadow="0 -2px 8px rgba(0,0,0,0.15)"
    >
      <Flex flexShrink={0} align="center">
        {look.icon}
      </Flex>
      <Text fontWeight="medium" noOfLines={2}>
        {look.text}
        {status === "connecting" && elapsed > 0 && (
          <Text as="span" opacity={0.85} marginStart={2} whiteSpace="nowrap">
            ({t("conn.elapsed", { s: elapsed })})
          </Text>
        )}
      </Text>
      {status !== "restored" && (
        <Button
          size="xs"
          variant="outline"
          color="white"
          borderColor="whiteAlpha.700"
          _hover={{ bg: "whiteAlpha.200" }}
          leftIcon={<FiRefreshCw />}
          onClick={() => void checkServer()}
          flexShrink={0}
        >
          {t("conn.retry")}
        </Button>
      )}
    </Flex>
  );
}
