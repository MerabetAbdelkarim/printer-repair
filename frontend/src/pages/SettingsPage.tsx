import { useState } from "react";
import type { ReactNode } from "react";
import {
  Box,
  Flex,
  Text,
  Icon,
  SimpleGrid,
  useColorMode,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  VStack,
} from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { IconType } from "react-icons";
import { FiUsers, FiLock, FiDatabase, FiChevronRight, FiShield, FiCheck } from "react-icons/fi";
import { PreferenceRows, SETTINGS_ROW } from "../components/PreferenceToggles";
import { Section, PageHeader } from "../components/ui";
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
      <>
        <PageHeader title={t("settings.changePassword")} subtitle={t("settings.changePasswordHint")} />
        {/* Form first; on a computer the tips sit beside it instead of leaving the space empty */}
        <Flex gap={4} align="flex-start" direction={{ base: "column", lg: "row" }}>
          <Section w="full" maxW="500px" flexShrink={0}>
            <ChangePasswordForm />
          </Section>
          <Box display={{ base: "none", lg: "block" }} {...SETTINGS_ROW} p={5} maxW="380px">
            <Flex align="center" gap={2} mb={3}>
              <Icon as={FiShield} color="brand.500" boxSize={5} />
              <Text fontWeight="semibold">{t("settings.tipsTitle")}</Text>
            </Flex>
            <VStack align="stretch" spacing={2.5}>
              {(["settings.tip1", "settings.tip2", "settings.tip3"] as const).map((k) => (
                <Flex key={k} gap={2} align="flex-start">
                  <Icon as={FiCheck} color="green.500" mt={1} flexShrink={0} />
                  <Text fontSize="sm" color="text.muted">{t(k)}</Text>
                </Flex>
              ))}
            </VStack>
          </Box>
        </Flex>
      </>
    ),
  });
  if (isAdmin && backupsEnabled) {
    items.push({ key: "backup", label: t("backup.title"), icon: FiDatabase, render: () => <BackupSection /> });
  }

  const current = items.find((i) => i.key === active) ?? null;

  const hoverBg = colorMode === "dark" ? "gray.700" : "gray.50";
  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";
  const chevronFlip = isRtl ? "scaleX(-1)" : undefined;

  return (
    <Box>
      {/* Inside a sub-page, the trail leads back to the settings list */}
      {current && (
      <Breadcrumb
        mb={3}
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
      )}

      {/* Sub-pages bring their own title (Workers has its title, subtitle and add button), so it is not shown twice */}
      {!current && <PageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />}

      {current ? (
        current.render()
      ) : (
        // One column on phones; two side by side once the sidebar is there
        <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={3} maxW="1100px" alignItems="start">
          {/* Theme and language: phones only. On a computer the sidebar already has both, so here they were a repeat.
              display: contents keeps the rows as direct grid cells */}
          <Box display={{ base: "contents", lg: "none" }}>
            <PreferenceRows />
          </Box>

          {items.map((item) => (
            <Flex
              key={item.key}
              as="button"
              onClick={() => setActive(item.key)}
              align="center"
              gap={3}
              {...SETTINGS_ROW}
              textAlign="start"
              _hover={{ bg: hoverBg, borderColor: "brand.300" }}
              transition="background 0.15s, border-color 0.15s"
            >
              <Icon as={item.icon} boxSize={5} color="brand.500" />
              <Text flex="1" fontWeight="medium">
                {item.label}
              </Text>
              <Icon as={FiChevronRight} color={mutedFg} transform={chevronFlip} />
            </Flex>
          ))}
        </SimpleGrid>
      )}
    </Box>
  );
}
