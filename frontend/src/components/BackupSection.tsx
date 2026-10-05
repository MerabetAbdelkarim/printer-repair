import { useState, useCallback, useRef } from "react";
import {
  Box, Button, HStack, VStack, Text, Badge, Table, Thead, Tbody, Tr, Th, Td,
  useDisclosure, AlertDialog, AlertDialogBody, AlertDialogFooter, AlertDialogHeader,
  AlertDialogContent, AlertDialogOverlay, Alert, AlertIcon, Spinner,
  Tooltip, IconButton, Flex,
} from "@chakra-ui/react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FiDownload, FiTrash2, FiRefreshCw, FiDatabase, FiClock, FiAlertTriangle } from "react-icons/fi";
import { backupService } from "../services/backupService";
import type { Backup } from "../services/backupService";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { Role } from "../types";
import { apiErrorMessage } from "../utils/apiError";

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString("en-GB");
}

const statusColorScheme: Record<string, string> = {
  PENDING: "yellow",
  RUNNING: "blue",
  COMPLETED: "green",
  FAILED: "red",
  CORRUPTED: "red",
  RESTORING: "purple",
};

const typeColorScheme: Record<string, string> = {
  MANUAL: "blue",
  AUTOMATIC: "teal",
  SAFETY: "orange",
};

export function BackupSection() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === Role.ADMIN;

  const [selectedBackup, setSelectedBackup] = useState<Backup | null>(null);
  const [actionType, setActionType] = useState<"delete" | "restore" | null>(null);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const cancelRef = useRef<any>(null);

  const { data: backupsData, isLoading, refetch } = useQuery({
    queryKey: ["backups"],
    queryFn: () => backupService.getBackups(1, 50),
    enabled: isAdmin,
  });

  const { data: schedulerStatus } = useQuery({
    queryKey: ["backup-scheduler"],
    queryFn: () => backupService.getSchedulerStatus(),
    enabled: isAdmin,
  });

  const createMutation = useMutation({
    mutationFn: () => backupService.createBackup(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backups"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => backupService.deleteBackup(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backups"] });
      onClose();
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (backupId: string) => backupService.restoreBackup(backupId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backups"] });
      onClose();
    },
  });

  const handleAction = useCallback(() => {
    if (!selectedBackup) return;
    if (actionType === "delete") {
      deleteMutation.mutate(selectedBackup.id);
    } else if (actionType === "restore") {
      restoreMutation.mutate(selectedBackup.backupId);
    }
  }, [selectedBackup, actionType, deleteMutation, restoreMutation]);

  const openAction = useCallback((backup: Backup, type: "delete" | "restore") => {
    setSelectedBackup(backup);
    setActionType(type);
    onOpen();
  }, [onOpen]);

  if (!isAdmin) return null;

  const backups = backupsData?.backups || [];

  return (
    <Box>
      <Flex justify="space-between" align="center" mb={4}>
        <HStack spacing={2}>
          <FiDatabase />
          <Text fontSize="lg" fontWeight="bold">
            {t("backup.title")}
          </Text>
        </HStack>
        <HStack spacing={2}>
          <Tooltip label={t("backup.refresh")}>
            <IconButton
              aria-label={t("backup.refresh")}
              icon={<FiRefreshCw />}
              size="sm"
              variant="ghost"
              onClick={() => refetch()}
              isLoading={isLoading}
            />
          </Tooltip>
          <Button
            leftIcon={<FiDatabase />}
            colorScheme="brand"
            size="sm"
            onClick={() => createMutation.mutate()}
            isLoading={createMutation.isPending}
          >
            {t("backup.create")}
          </Button>
        </HStack>
      </Flex>

      {createMutation.isError && (
        <Alert status="error" borderRadius="md" mb={4}>
          <AlertIcon />
          {apiErrorMessage(createMutation.error, t) || t("backup.createError")}
        </Alert>
      )}

      {createMutation.isSuccess && (
        <Alert status="success" borderRadius="md" mb={4}>
          <AlertIcon />
          {t("backup.createSuccess")}
        </Alert>
      )}

      {schedulerStatus && (
        <Box mb={4} p={3} bg="gray.50" _dark={{ bg: "gray.700" }} borderRadius="md">
          <HStack spacing={4} fontSize="sm">
            <HStack spacing={1}>
              <FiClock />
              <Text fontWeight="medium">{t("backup.autoBackup")}:</Text>
              <Badge colorScheme={schedulerStatus.enabled ? "green" : "gray"}>
                {schedulerStatus.enabled ? t("backup.enabled") : t("backup.disabled")}
              </Badge>
            </HStack>
            {schedulerStatus.enabled && (
              <>
                <Text>{t("backup.frequency")}: {schedulerStatus.frequency}</Text>
                <Text>{t("backup.time")}: {schedulerStatus.time}</Text>
              </>
            )}
            <Text>{t("backup.retention")}: {schedulerStatus.retentionCount}</Text>
          </HStack>
        </Box>
      )}

      {isLoading ? (
        <Flex justify="center" p={8}>
          <Spinner />
        </Flex>
      ) : backups.length === 0 ? (
        <Box textAlign="center" p={8} color="gray.500">
          <FiDatabase size={32} />
          <Text mt={2}>{t("backup.noBackups")}</Text>
        </Box>
      ) : (
        <Box overflowX="auto">
          <Table size="sm" variant="simple">
            <Thead>
              <Tr>
                <Th>{t("backup.date")}</Th>
                <Th>{t("backup.type")}</Th>
                <Th>{t("backup.size")}</Th>
                <Th>{t("backup.records")}</Th>
                <Th>{t("backup.createdBy")}</Th>
                <Th>{t("backup.status")}</Th>
                <Th>{t("backup.actions")}</Th>
              </Tr>
            </Thead>
            <Tbody>
              {backups.map((backup) => (
                <Tr key={backup.id}>
                  <Td fontSize="xs">{formatDate(backup.createdAt)}</Td>
                  <Td>
                    <Badge colorScheme={typeColorScheme[backup.type] || "gray"} fontSize="xs">
                      {backup.type}
                    </Badge>
                  </Td>
                  <Td fontSize="xs">{formatFileSize(backup.fileSize)}</Td>
                  <Td fontSize="xs">{backup.recordCount.toLocaleString("en-US")}</Td>
                  <Td fontSize="xs">{backup.creator?.fullName || "—"}</Td>
                  <Td>
                    <Badge colorScheme={statusColorScheme[backup.status] || "gray"} fontSize="xs">
                      {backup.status}
                    </Badge>
                    {backup.errorMessage && (
                      <Tooltip label={backup.errorMessage}>
                        <Box as="span" ml={1} color="red.500">
                          <FiAlertTriangle size={12} />
                        </Box>
                      </Tooltip>
                    )}
                  </Td>
                  <Td>
                    <HStack spacing={1}>
                      {backup.status === "COMPLETED" && (
                        <>
                          <Tooltip label={t("backup.download")}>
                            <IconButton
                              aria-label={t("backup.download")}
                              icon={<FiDownload />}
                              size="sm"
                              variant="outline"
                              colorScheme="blue"
                              onClick={() => backupService.downloadBackup(backup.backupId)}
                            />
                          </Tooltip>
                          <Tooltip label={t("backup.restore")}>
                            <IconButton
                              aria-label={t("backup.restore")}
                              icon={<FiRefreshCw />}
                              size="sm"
                              variant="outline"
                              colorScheme="orange"
                              onClick={() => openAction(backup, "restore")}
                            />
                          </Tooltip>
                        </>
                      )}
                      {backup.type !== "SAFETY" && (
                        <Tooltip label={t("backup.delete")}>
                          <IconButton
                            aria-label={t("backup.delete")}
                            icon={<FiTrash2 />}
                            size="sm"
                            variant="outline"
                            colorScheme="red"
                            onClick={() => openAction(backup, "delete")}
                          />
                        </Tooltip>
                      )}
                    </HStack>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </Box>
      )}

      <AlertDialog isOpen={isOpen} leastDestructiveRef={cancelRef} onClose={onClose}>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              {actionType === "restore" ? t("backup.restoreConfirmTitle") : t("backup.deleteConfirmTitle")}
            </AlertDialogHeader>

            <AlertDialogBody>
              {actionType === "restore" ? (
                <VStack align="stretch" spacing={3}>
                  <Alert status="warning" borderRadius="md">
                    <AlertIcon />
                    {t("backup.restoreWarning")}
                  </Alert>
                  {selectedBackup && (
                    <Box p={3} bg="gray.50" _dark={{ bg: "gray.700" }} borderRadius="md" fontSize="sm">
                      <VStack align="stretch" spacing={1}>
                        <Text><strong>{t("backup.date")}:</strong> {formatDate(selectedBackup.createdAt)}</Text>
                        <Text><strong>{t("backup.size")}:</strong> {formatFileSize(selectedBackup.fileSize)}</Text>
                        <Text><strong>{t("backup.records")}:</strong> {selectedBackup.recordCount.toLocaleString("en-US")}</Text>
                        <Text><strong>{t("backup.version")}:</strong> {selectedBackup.applicationVersion}</Text>
                      </VStack>
                    </Box>
                  )}
                </VStack>
              ) : (
                <Text>{t("backup.deleteConfirmBody")}</Text>
              )}
            </AlertDialogBody>

            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={onClose}>
                {t("backup.cancel")}
              </Button>
              <Button
                colorScheme={actionType === "restore" ? "orange" : "red"}
                onClick={handleAction}
                ml={3}
                isLoading={deleteMutation.isPending || restoreMutation.isPending}
              >
                {actionType === "restore" ? t("backup.restoreAndBackup") : t("backup.confirmDelete")}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}
