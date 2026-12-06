import { Box, Divider } from "@chakra-ui/react";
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

  // Hosted deployments rely on the database provider's backups, so the section is hidden there
  const { data: backupsEnabled } = useQuery({
    queryKey: ["backup-feature"],
    queryFn: () => backupService.isFeatureEnabled(),
    enabled: isAdmin,
    staleTime: Infinity,
  });

  return (
    <Box>
      <PageHeader title={t("settings.title")} subtitle={t("settings.changePassword")} />

      <Section maxW="500px">
        <ChangePasswordForm />
      </Section>

      {isAdmin && (
        <>
          <Divider my={8} />
          <WorkersPage />
        </>
      )}

      {isAdmin && backupsEnabled && (
        <>
          <Divider my={8} />
          <BackupSection />
        </>
      )}
    </Box>
  );
}
