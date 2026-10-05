import { useState, useCallback, useMemo } from "react";
import {
  Box, Button, Text, HStack, IconButton, InputGroup, InputLeftElement, Input, Tooltip, Select, Spinner,
} from "@chakra-ui/react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { customerService } from "../services";
import { Customer, PaginatedCustomers, CustomerDependencies } from "../types";
import { FiEdit2, FiTrash2, FiPlus, FiSearch, FiEye } from "react-icons/fi";
import { CustomerFormModal } from "../components/CustomerFormModal";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Role } from "../types";
import { PageHeader, LoadingState, ErrorState, ConfirmDialog, HistoryCounts } from "../components/ui";
import { DataTable, Column } from "../components/table";
import { apiErrorMessage } from "../utils/apiError";



export function CustomersPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");

  const page = Number(searchParams.get("page") || "1");
  const limit = Number(searchParams.get("limit") || "10");
  const sortBy = (searchParams.get("sortBy") || "createdAt") as "fullName" | "createdAt";
  const sortOrder = (searchParams.get("sortOrder") || "desc") as "asc" | "desc";

  const isAdmin = user?.role === Role.ADMIN;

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
      q: searchParams.get("q") || undefined,
      page,
      limit,
      sortBy,
      sortOrder,
    }),
    [searchParams, page, limit, sortBy, sortOrder]
  );

  const { data, isFetching, isPending, isError, error } = useQuery<PaginatedCustomers>({
    queryKey: ["customers", filters],
    queryFn: () => customerService.findAll(filters),
    placeholderData: (prev) => prev,
  });

  // Checked every time the dialog opens: repair orders or invoices block deletion
  const depsQuery = useQuery<CustomerDependencies>({
    queryKey: ["customerDependencies", deleteTarget?.id],
    queryFn: () => customerService.getDependencies(deleteTarget!.id),
    enabled: !!deleteTarget,
    gcTime: 0,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => customerService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setDeleteTarget(null);
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ["customerDependencies"] }),
  });

  const closeDeleteDialog = () => {
    setDeleteTarget(null);
    deleteMutation.reset();
  };

  const handleEdit = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsEditing(true);
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setSelectedCustomer(null);
    setIsEditing(false);
    setIsFormOpen(true);
  };

  const handleView = (customer: Customer) => navigate(`/customers/${customer.id}`);

  const handleFormSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["customers"] });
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

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchInput(value);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      updateParams({ q: searchInput || undefined, page: "1" });
    }
  };

  const columns: Column<Customer>[] = useMemo(
    () => [
      {
        key: "fullName",
        label: t("customers.table.fullName"),
        sortable: true,
        render: (c) => <Text fontWeight="medium">{c.fullName}</Text>,
      },
      {
        key: "phone",
        label: t("customers.table.phone"),
        sortable: false,
        render: (c) => <Text>{c.phone}</Text>,
      },
      {
        key: "city",
        label: t("customers.table.city"),
        sortable: false,
        render: (c) => <Text>{c.city || "-"}</Text>,
      },
      {
        key: "createdAt",
        label: t("customers.table.createdAt"),
        sortable: true,
        render: (c) => <Text>{new Date(c.createdAt).toLocaleDateString()}</Text>,
      },
      {
        key: "actions",
        label: t("customers.table.actions"),
        sortable: false,
        width: "140px",
        render: (c) => (
          <HStack spacing={1}>
            <Tooltip label={t("customers.view")}>
              <IconButton
                aria-label={t("customers.viewAria")}
                icon={<FiEye />} size="sm" variant="ghost" colorScheme="blue"
                onClick={(e) => { e.stopPropagation(); handleView(c); }}
              />
            </Tooltip>
            {isAdmin && (
              <>
                <Tooltip label={t("customers.edit")}>
                  <IconButton
                    aria-label={t("customers.editAria")}
                    icon={<FiEdit2 />} size="sm" variant="ghost"
                    onClick={(e) => { e.stopPropagation(); handleEdit(c); }}
                  />
                </Tooltip>
                <Tooltip label={t("customers.delete")}>
                  <IconButton
                    aria-label={t("customers.deleteAria")}
                    icon={<FiTrash2 />} size="sm" variant="ghost" colorScheme="red"
                    onClick={(e) => { e.stopPropagation(); setDeleteTarget(c); }}
                  />
                </Tooltip>
              </>
            )}
          </HStack>
        ),
      },
    ],
    [t, isAdmin, handleView, handleEdit]
  );


  const deleteDialog = (() => {
    const name = deleteTarget?.fullName;
    const deps = depsQuery.data;
    const actionError = deleteMutation.error as any;

    if (depsQuery.isPending) {
      return {
        title: t("customers.deleteTitle"),
        body: <HStack><Spinner size="sm" /><Text>{t("dialog.checking")}</Text></HStack>,
        showConfirm: false,
      };
    }
    if (depsQuery.isError || !deps) {
      return {
        title: t("customers.deleteTitle"),
        body: <Text color="red.500">{t("dialog.checkError")}</Text>,
        showConfirm: false,
      };
    }
    if (deps.canDelete) {
      return {
        title: t("customers.deleteNoHistoryTitle"),
        body: (
          <>
            <Text>{t("customers.deleteNoHistoryBody", { name })}</Text>
            {deps.printers > 0 && (
              <Text mt={2} color="orange.500">{t("customers.printersWillBeDeleted", { n: deps.printers })}</Text>
            )}
            {actionError && (
              <Text color="red.500" fontSize="sm" mt={2}>
                {apiErrorMessage(actionError, t) || t("customerForm.generalError")}
              </Text>
            )}
          </>
        ),
        confirmLabel: t("customers.deletePermanently"),
        onConfirm: () => deleteMutation.mutate(deleteTarget!.id),
        isLoading: deleteMutation.isPending,
        showConfirm: true,
      };
    }
    return {
      title: t("customers.cannotDeleteTitle"),
      body: (
        <>
          <Text>{t("customers.hasHistoryBody", { name })}</Text>
          <HistoryCounts items={[
            { label: t("history.repairOrders", { n: deps.repairOrders }), count: deps.repairOrders },
            { label: t("history.invoices", { n: deps.invoices }), count: deps.invoices },
          ]} />
          <Text>{t("customers.keepHistory")}</Text>
        </>
      ),
      cancelLabel: t("dialog.ok"),
      showConfirm: false,
    };
  })();

  if (isPending && !data) return <LoadingState />;
  if (isError && !data) return <ErrorState message={error instanceof Error ? error.message : t("customers.loadingError")} />;

  return (
    <Box>
      <PageHeader
        title={t("customers.title")}
        subtitle={t("customers.subtitle")}
        actions={isAdmin && (
          <Button leftIcon={<FiPlus />} colorScheme="brand" onClick={handleCreate}>
            {t("customers.addCustomer")}
          </Button>
        )}
      />

      <HStack mb={4} spacing={4}>
        <InputGroup maxW="320px">
          <InputLeftElement><FiSearch /></InputLeftElement>
          <Input
            placeholder={t("customers.searchPlaceholder")}
            value={searchInput}
            onChange={handleSearchChange}
            onKeyDown={handleSearchKeyDown}
          />
        </InputGroup>
        <HStack spacing={2}>
          <Select
            value={sortBy}
            onChange={(e) => updateParams({ sortBy: e.target.value, page: "1" })}
            w="auto"
          >
            <option value="createdAt">{t("customers.sortByDate")}</option>
            <option value="fullName">{t("customers.sortByName")}</option>
          </Select>
          <Button
            size="md" variant="outline"
            onClick={() => updateParams({ sortOrder: sortOrder === "asc" ? "desc" : "asc" })}
          >
            {sortOrder === "asc" ? "↑" : "↓"}
          </Button>
        </HStack>
      </HStack>

      <DataTable
        columns={columns}
        data={data?.customers || []}
        isLoading={isPending && !data}
        isFetching={isFetching}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        onRowClick={handleView}
        rowKey={(c) => c.id}
        emptyMessage={t("customers.noResults")}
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
        isLoading={deleteDialog.isLoading}
        showConfirm={deleteDialog.showConfirm}
      />

      <CustomerFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        customer={selectedCustomer}
        isEditing={isEditing}
        onSuccess={handleFormSuccess}
      />
    </Box>
  );
}
