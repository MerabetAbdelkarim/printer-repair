import { useState } from "react";
import type { ReactNode } from "react";
import {
  Box,
  Flex,
  Text,
  Icon,
  VStack,
  useColorMode,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
} from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { IconType } from "react-icons";
import { FiUsers, FiLock, FiDatabase, FiChevronRight } from "react-icons/fi";
import { PreferenceRows } from "../components/PreferenceToggles";
import { Section } from "../components/ui";
import { BackupSection } from "../components/BackupSection";
import { ChangePasswordForm } from "../components/ChangePasswordForm";
import { WorkersPage } from "./WorkersPage";
import { backupService } from "../services/backupService";
import { useAuth } from "../hooks/useAuth";
import { Role } from "../types";

type SectionKey = "workers" | "password" | "backup";

interface SettingsItem {
  key: SectionKey;
  label: string;
  icon: IconType;
  render: () => ReactNode;
}

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { colorMode } = useColorMode();
  const isAdmin = user?.role === Role.ADMIN;
  const [active, setActive] = useState<SectionKey | null>(null);
  const isRtl = i18n.language === "ar";

  // Hosted deployments rely on the database provider's backups, so the entry is hidden there
  const { data: backupsEnabled } = useQuery({
    queryKey: ["backup-feature"],
    queryFn: () => backupService.isFeatureEnabled(),
    enabled: isAdmin,
    staleTime: Infinity,
  });

  const items: SettingsItem[] = [];
  if (isAdmin) {
    items.push({ key: "workers", label: t("nav.workers"), icon: FiUsers, render: () => <WorkersPage /> });
  }
  items.push({
    key: "password",
    label: t("settings.changePassword"),
    icon: FiLock,
    render: () => (
      <Section maxW="500px">
        <ChangePasswordForm />
      </Section>
    ),
  });
  if (isAdmin && backupsEnabled) {
    items.push({ key: "backup", label: t("backup.title"), icon: FiDatabase, render: () => <BackupSection /> });
  }

  const current = items.find((i) => i.key === active) ?? null;

  const hoverBg = colorMode === "dark" ? "gray.700" : "gray.50";
  const borderColor = colorMode === "dark" ? "gray.700" : "gray.200";
  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";
  const chevronFlip = isRtl ? "scaleX(-1)" : undefined;

  return (
    <Box>
      <Breadcrumb
        mb={6}
        fontWeight="medium"
        spacing={2}
        separator={<Icon as={FiChevronRight} color={mutedFg} transform={chevronFlip} />}
      >
        <BreadcrumbItem isCurrentPage={!current}>
          <BreadcrumbLink onClick={() => setActive(null)} cursor="pointer" color={current ? "brand.500" : undefined}>
            {t("settings.title")}
          </BreadcrumbLink>
        </BreadcrumbItem>
        {current && (
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink>{current.label}</BreadcrumbLink>
          </BreadcrumbItem>
        )}
      </Breadcrumb>

      {current ? (
        current.render()
      ) : (
        <VStack align="stretch" spacing={2} maxW="600px">
          {/* Changed in place, no sub-page */}
          <PreferenceRows />

          {items.map((item) => (
            <Flex
              key={item.key}
              as="button"
              onClick={() => setActive(item.key)}
              align="center"
              gap={3}
              px={4}
              py={3}
              borderWidth="1px"
              borderColor={borderColor}
              borderRadius="lg"
              textAlign="start"
              _hover={{ bg: hoverBg }}
              transition="background 0.15s"
            >
              <Icon as={item.icon} boxSize={5} color="brand.500" />
              <Text flex="1" fontWeight="medium">
                {item.label}
              </Text>
              <Icon as={FiChevronRight} color={mutedFg} transform={chevronFlip} />
            </Flex>
          ))}
        </VStack>
      )}
    </Box>
  );
}
