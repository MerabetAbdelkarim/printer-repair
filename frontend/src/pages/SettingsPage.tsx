import { Box, Tabs, TabList, TabPanels, Tab, TabPanel } from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Section, PageHeader } from "../components/ui";
import { BackupSection } from "../components/BackupSection";
import { ChangePasswordForm } from "../components/ChangePasswordForm";
import { WorkersPage } from "./WorkersPage";
import { backupService } from "../services/backupService";
import { useAuth } from "../hooks/useAuth";
import { Role } from "../types";

export function SettingsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isAdmin = user?.role === Role.ADMIN;

  // Hosted deployments rely on the database provider's backups, so the tab is hidden there
  const { data: backupsEnabled } = useQuery({
    queryKey: ["backup-feature"],
    queryFn: () => backupService.isFeatureEnabled(),
    enabled: isAdmin,
    staleTime: Infinity,
  });

  return (
    <Box>
      <PageHeader title={t("settings.title")} />

      {/* isLazy: each section loads only when its tab is opened */}
      <Tabs variant="enclosed" colorScheme="brand" isLazy>
        <TabList>
          {isAdmin && <Tab>{t("nav.workers")}</Tab>}
          <Tab>{t("settings.changePassword")}</Tab>
          {isAdmin && backupsEnabled && <Tab>{t("backup.title")}</Tab>}
        </TabList>

        <TabPanels>
          {isAdmin && (
            <TabPanel px={0}>
              <WorkersPage />
            </TabPanel>
          )}

          <TabPanel px={0}>
            <Section maxW="500px">
              <ChangePasswordForm />
            </Section>
          </TabPanel>

          {isAdmin && backupsEnabled && (
            <TabPanel px={0}>
              <BackupSection />
            </TabPanel>
          )}
        </TabPanels>
      </Tabs>
    </Box>
  );
}
