import { useState, useCallback, useMemo } from "react";
import {
  Box, Button, Text, Badge, HStack, IconButton, Tooltip, Spinner, useToast, useClipboard,
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter, Code, Alert, AlertIcon,
} from "@chakra-ui/react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { userService } from "../services";
import { User, Role, PaginatedUsers, UserDependencies } from "../types";
import { FiEdit2, FiTrash2, FiUserCheck, FiUserX, FiLock, FiPlus } from "react-icons/fi";
import { UserFormModal } from "../components/UserFormModal";
import { useTranslation } from "react-i18next";
import { PageHeader, LoadingState, ErrorState, ConfirmDialog, HistoryCounts } from "../components/ui";
import { DataTable, Column } from "../components/table";
import { apiErrorMessage } from "../utils/apiError";

export function WorkersPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [tempPassword, setTempPassword] = useState<{ name: string; password: string } | null>(null);
  const { onCopy, hasCopied, setValue: setClipboardValue } = useClipboard("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const page = Number(searchParams.get("page") || "1");
  const limit = Number(searchParams.get("limit") || "10");
  const search = searchParams.get("q") || "";
  const sortBy = searchParams.get("sortBy") || "createdAt";
  const sortOrder = (searchParams.get("sortOrder") || "desc") as "asc" | "desc";

  const updateParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(updates)) {
          if (value === undefined || value === "") next.delete(key);
          else next.set(key, value);
        }
        return next;
      });
    },
    [setSearchParams]
  );

  const filters = useMemo(
    () => ({
      q: search || undefined,
      page,
      limit,
      sortBy: sortBy as "fullName" | "username" | "createdAt",
      sortOrder,
    }),
    [search, page, limit, sortBy, sortOrder]
  );

  const { data, isLoading, isError, error } = useQuery<PaginatedUsers>({
    queryKey: ["users", filters],
    queryFn: () => userService.findAll(filters),
    placeholderData: (prev) => prev,
  });

  // Checked every time the dialog opens: any linked record means "disable only"
  const depsQuery = useQuery<UserDependencies>({
    queryKey: ["userDependencies", deleteTarget?.id],
    queryFn: () => userService.getDependencies(deleteTarget!.id),
    enabled: !!deleteTarget,
    gcTime: 0,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => userService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setDeleteTarget(null);
    },
    // History may have appeared since the check; refresh so the dialog offers "disable" instead
    onError: () => queryClient.invalidateQueries({ queryKey: ["userDependencies"] }),
  });

  const disableMutation = useMutation({
    mutationFn: (u: User) => userService.update(u.id, { isActive: false }),
    onSuccess: (_data, u) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setDeleteTarget(null);
      toast({ status: "success", title: t("workers.disabledSuccess", { name: u.fullName }) });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (id: number) => userService.toggleActive(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
    onError: (err: any) => toast({
      status: "error",
      title: apiErrorMessage(err, t) || t("workers.actionError"),
    }),
  });

  const closeDeleteDialog = () => {
    setDeleteTarget(null);
    deleteMutation.reset();
    disableMutation.reset();
  };

  const resetPasswordMutation = useMutation({
    mutationFn: (u: User) => userService.resetPassword(u.id),
    onSuccess: ({ temporaryPassword }, u) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setResetTarget(null);
      setClipboardValue(temporaryPassword);
      setTempPassword({ name: u.fullName, password: temporaryPassword });
    },
    onError: (err: any) => toast({
      status: "error",
      title: apiErrorMessage(err, t) || t("workers.actionError"),
    }),
  });

  const handleEdit = (user: User) => {
    setSelectedUser(user);
    setIsEditing(true);
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setSelectedUser(null);
    setIsEditing(false);
    setIsFormOpen(true);
  };

  const handleFormSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["users"] });
    setIsFormOpen(false);
  };

  const handleSort = useCallback(
    (key: string) => {
      if (sortBy === key) {
        updateParams({ sortOrder: sortOrder === "asc" ? "desc" : "asc", page: "1" });
      } else {
        updateParams({ sortBy: key, sortOrder: "asc", page: "1" });
      }
    },
    [sortBy, sortOrder, updateParams]
  );

  const users = data?.users || [];
  const nonAdminUsers = useMemo(() => users.filter((u) => u.role !== Role.ADMIN), [users]);

  const columns: Column<User>[] = useMemo(
    () => [
      {
        key: "fullName",
        label: t("workers.table.fullName"),
        sortable: true,
        render: (u) => <Text fontWeight="medium">{u.fullName}</Text>,
      },
      {
        key: "username",
        label: t("workers.table.username"),
        sortable: true,
        render: (u) => <Text>{u.username}</Text>,
      },
      {
        key: "role",
        label: t("workers.table.role"),
        sortable: false,
        render: (u) => (
          <Badge colorScheme={u.role === Role.ADMIN ? "purple" : "blue"} variant="subtle">
            {u.role === Role.ADMIN ? t("role.admin") : t("role.worker")}
          </Badge>
        ),
      },
      {
        key: "isActive",
        label: t("workers.table.status"),
        sortable: false,
        render: (u) => (
          <Badge colorScheme={u.isActive ? "green" : "red"} variant="subtle">
            {u.isActive ? t("workers.active") : t("workers.inactive")}
          </Badge>
        ),
      },
      {
        key: "actions",
        label: t("workers.table.actions"),
        sortable: false,
        width: "200px",
        render: (u) => (
          <HStack spacing={1}>
            <Tooltip label={t("workers.edit")}>
              <IconButton
                aria-label={t("workers.editAria")}
                icon={<FiEdit2 />} size="sm" variant="ghost"
                onClick={(e) => { e.stopPropagation(); handleEdit(u); }}
              />
            </Tooltip>
            <Tooltip label={u.isActive ? t("workers.disable") : t("workers.enable")}>
              <IconButton
                aria-label={t("workers.toggleStatusAria")}
                icon={u.isActive ? <FiUserX /> : <FiUserCheck />}
                size="sm" variant="ghost"
                colorScheme={u.isActive ? "orange" : "green"}
                isLoading={toggleActiveMutation.isPending}
                onClick={(e) => { e.stopPropagation(); toggleActiveMutation.mutate(u.id); }}
              />
            </Tooltip>
            <Tooltip label={t("workers.resetPassword")}>
              <IconButton
                aria-label={t("workers.resetPasswordAria")}
                icon={<FiLock />} size="sm" variant="ghost"
                colorScheme="yellow"
                onClick={(e) => { e.stopPropagation(); setResetTarget(u); }}
              />
            </Tooltip>
            {u.role !== Role.ADMIN && (
              <Tooltip label={t("workers.delete")}>
                <IconButton
                  aria-label={t("workers.deleteAria")}
                  icon={<FiTrash2 />} size="sm" variant="ghost"
                  colorScheme="red"
                  onClick={(e) => { e.stopPropagation(); setDeleteTarget(u); }}
                />
              </Tooltip>
            )}
          </HStack>
        ),
      },
    ],
    [t, toggleActiveMutation, resetPasswordMutation]
  );

  const deleteDialog = (() => {
    const name = deleteTarget?.fullName;
    const deps = depsQuery.data;
    const actionError = (deleteMutation.error || disableMutation.error) as any;
    const errorText = actionError && (
      <Text color="red.500" fontSize="sm" mt={2}>
        {apiErrorMessage(actionError, t) || t("workers.actionError")}
      </Text>
    );

    if (depsQuery.isPending) {
      return {
        title: t("workers.deleteTitle"),
        body: <HStack><Spinner size="sm" /><Text>{t("dialog.checking")}</Text></HStack>,
        showConfirm: false,
      };
    }
    if (depsQuery.isError || !deps) {
      return {
        title: t("workers.deleteTitle"),
        body: <Text color="red.500">{t("dialog.checkError")}</Text>,
        showConfirm: false,
      };
    }
    if (deps.canDelete) {
      return {
        title: t("workers.deleteNoHistoryTitle"),
        body: <>{t("workers.deleteNoHistoryBody", { name })}{errorText}</>,
        confirmLabel: t("workers.deletePermanently"),
        onConfirm: () => deleteMutation.mutate(deleteTarget!.id),
        isLoading: deleteMutation.isPending,
        showConfirm: true,
      };
    }

    const history = (
      <>
        <Text>{t("workers.hasHistoryBody", { name })}</Text>
        <HistoryCounts items={[
          { label: t("history.repairOrders", { n: deps.repairOrders }), count: deps.repairOrders },
          { label: t("history.invoices", { n: deps.invoices }), count: deps.invoices },
          { label: t("history.backups", { n: deps.backups }), count: deps.backups },
          { label: t("history.backupLogs", { n: deps.backupLogs }), count: deps.backupLogs },
        ]} />
      </>
    );

    if (!deps.isActive) {
      return {
        title: t("workers.cannotDeleteTitle"),
        body: <>{history}<Text>{t("workers.alreadyDisabled")}</Text></>,
        cancelLabel: t("dialog.ok"),
        showConfirm: false,
      };
    }
    return {
      title: t("workers.cannotDeleteTitle"),
      body: <>{history}<Text>{t("workers.disableInstead")}</Text>{errorText}</>,
      confirmLabel: t("workers.disableWorker"),
      colorScheme: "orange",
      onConfirm: () => disableMutation.mutate(deleteTarget!),
      isLoading: disableMutation.isPending,
      showConfirm: true,
    };
  })();

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message={error instanceof Error ? error.message : t("workers.loadingError")} />;

  return (
    <Box>
      <PageHeader
        title={t("workers.title")}
        subtitle={t("workers.subtitle")}
        actions={
          <HStack spacing={3}>
            <Button leftIcon={<FiPlus />} colorScheme="brand" onClick={handleCreate}>
              {t("workers.addWorker")}
            </Button>
          </HStack>
        }
      />
      

      <DataTable
        columns={columns}
        data={nonAdminUsers}
        isLoading={isLoading}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        rowKey={(u) => u.id}
        emptyMessage={t("workers.noResults")}
        skeletonRows={Math.min(limit, 10)}
        pagination={data ? {
          page: data.page,
          totalPages: data.totalPages,
          total: data.total,
          limit,
          onChange: (p) => updateParams({ page: String(p) }),
          onLimitChange: (l) => updateParams({ limit: String(l), page: "1" }),
        } : undefined}
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={closeDeleteDialog}
        onConfirm={deleteDialog.onConfirm ?? closeDeleteDialog}
        title={deleteDialog.title}
        body={deleteDialog.body}
        confirmLabel={deleteDialog.confirmLabel}
        cancelLabel={deleteDialog.cancelLabel}
        colorScheme={deleteDialog.colorScheme}
        isLoading={deleteDialog.isLoading}
        showConfirm={deleteDialog.showConfirm}
      />

      <ConfirmDialog
        isOpen={!!resetTarget}
        onClose={() => setResetTarget(null)}
        onConfirm={() => resetTarget && resetPasswordMutation.mutate(resetTarget)}
        title={t("workers.resetConfirmTitle")}
        body={t("workers.resetConfirmBody", { name: resetTarget?.fullName })}
        confirmLabel={t("workers.resetConfirm")}
        colorScheme="yellow"
        isLoading={resetPasswordMutation.isPending}
      />

      {/* The temporary password is only ever shown here, once */}
      <Modal isOpen={!!tempPassword} onClose={() => setTempPassword(null)} closeOnOverlayClick={false} isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{t("workers.tempPasswordTitle")}</ModalHeader>
          <ModalBody>
            <Text mb={3}>{t("workers.tempPasswordBody", { name: tempPassword?.name })}</Text>
            <HStack>
              <Code dir="ltr" fontSize="xl" px={3} py={2} flex={1} textAlign="center" letterSpacing="wider">
                {tempPassword?.password}
              </Code>
              <Button onClick={onCopy} size="sm">{hasCopied ? t("workers.copied") : t("workers.copy")}</Button>
            </HStack>
            <Alert status="info" borderRadius="md" fontSize="sm" mt={4}>
              <AlertIcon />
              {t("workers.tempPasswordNote")}
            </Alert>
          </ModalBody>
          <ModalFooter>
            <Button colorScheme="brand" onClick={() => setTempPassword(null)}>{t("workers.done")}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <UserFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        user={selectedUser}
        isEditing={isEditing}
        onSuccess={handleFormSuccess}
      />
    </Box>
  );
}
