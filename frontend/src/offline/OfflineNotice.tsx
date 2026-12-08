import { Flex, Text, useColorModeValue } from "@chakra-ui/react";
import { FiCloudOff } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useConnectionStatus } from "../connection/connectionStatus";
import { useSnapshotTime } from "./snapshotStore";

function formatTime(iso: string, lang: string) {
  const date = new Date(iso);
  const locale = lang === "ar" ? "ar-DZ" : "en-GB";
  const time = date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const isToday = date.toDateString() === new Date().toDateString();
  return isToday ? time : `${date.toLocaleDateString(locale, { day: "numeric", month: "short" })} ${time}`;
}

/** One-line notice while offline: data comes from the on-device copy and cannot be changed. */
export function OfflineNotice() {
  const { t, i18n } = useTranslation();
  const { status } = useConnectionStatus();
  const snapshotTime = useSnapshotTime();
  const bg = useColorModeValue("orange.50", "orange.900");
  const color = useColorModeValue("orange.800", "orange.100");

  if (status !== "offline" && status !== "connecting") return null;

  return (
    <Flex role="status" align="center" gap={2} bg={bg} color={color} px={3} py={2} borderRadius="md" mb={4} fontSize="sm">
      <FiCloudOff style={{ flexShrink: 0 }} />
      <Text>
        {snapshotTime
          ? t("offline.readOnly", { time: formatTime(snapshotTime, i18n.language) })
          : t("offline.noCopy")}
      </Text>
    </Flex>
  );
}
