import { useState, useCallback, useMemo } from "react";
import {
  Box, Text, HStack, InputGroup, InputLeftElement, Input,
  Badge, IconButton, Tooltip, Select, Button,
} from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiSearch, FiChevronRight } from "react-icons/fi";
import { printerService } from "../services";
import { Printer, PrinterFilters, PaginatedPrinters } from "../types";
import { PageHeader, LoadingState, ErrorState } from "../components/ui";
import { DataTable, Column } from "../components/table";



export function PrintersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");

  const page = Number(searchParams.get("page") || "1");
  const limit = Number(searchParams.get("limit") || "10");
  const sortBy = (searchParams.get("sortBy") || "createdAt") as PrinterFilters["sortBy"];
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
      q: searchParams.get("q") || undefined,
      page,
      limit,
      sortBy,
      sortOrder,
    }),
    [searchParams, page, limit, sortBy, sortOrder]
  );

  const { data, isLoading, isError } = useQuery<PaginatedPrinters>({
    queryKey: ["printers", filters],
    queryFn: () => printerService.findAll(filters),
    placeholderData: (prev) => prev,
  });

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

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      updateParams({ q: searchInput || undefined, page: "1" });
    }
  };

  const columns: Column<Printer>[] = useMemo(
    () => [
      {
        key: "customer",
        label: t("repairOrders.table.customer"),
        sortable: false,
        render: (p) => <Text fontSize="sm">{p.customer.fullName}</Text>,
      },
      {
        key: "brand",
        label: t("repairOrderForm.brandLabel"),
        sortable: true,
        render: (p) => (
          <>
            <Text fontSize="sm">{p.brand}</Text>
            {/* On phones the model column is hidden, so the model sits under the brand */}
            <Text fontSize="xs" color="gray.500" display={{ base: "block", md: "none" }}>{p.model}</Text>
          </>
        ),
      },
      {
        key: "model",
        label: t("repairOrderForm.modelLabel"),
        sortable: true,
        hideOnMobile: true,
        render: (p) => <Text fontSize="sm">{p.model}</Text>,
      },
      {
        key: "serialNumber",
        label: t("repairOrderForm.serialNumberLabel"),
        sortable: false,
        hideOnMobile: true,
        render: (p) => <Text fontSize="sm">{p.serialNumber || "-"}</Text>,
      },
      {
        key: "repairCount",
        label: t("printers.repairCount"),
        sortable: false,
        render: (p) => (
          <Badge colorScheme="blue" fontSize="xs">
            {p._count?.repairOrders || 0}
          </Badge>
        ),
      },
      {
        key: "lastRepair",
        label: t("printers.lastRepair"),
        sortable: true,
        hideOnMobile: true,
        render: (p) => (
          <Text fontSize="sm">
            {p.repairOrders && p.repairOrders.length > 0
              ? new Date(p.repairOrders[0]!.receivedAt).toLocaleDateString()
              : "-"}
          </Text>
        ),
      },
      {
        key: "actions",
        label: "",
        sortable: false,
        width: "50px",
        hideOnMobile: true,
        render: (p) => (
          <Tooltip label={t("printers.viewDetails")}>
            <IconButton
              aria-label={t("printers.viewDetails")}
              icon={<FiChevronRight />} size="xs" variant="ghost"
              onClick={(e) => { e.stopPropagation(); navigate(`/printers/${p.id}`); }}
            />
          </Tooltip>
        ),
      },
    ],
    [t, navigate]
  );

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message={t("printers.loadingError")} />;

  return (
    <Box>
      <PageHeader title={t("printers.title")} subtitle={t("printers.subtitle")} />

      <HStack mb={4} spacing={{ base: 2, md: 4 }} flexWrap="wrap">
        <InputGroup maxW={{ base: "full", md: "400px" }}>
          <InputLeftElement><FiSearch /></InputLeftElement>
          <Input
            placeholder={t("printers.searchPlaceholder")}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearchKeyDown}
          />
        </InputGroup>
        <HStack spacing={2}>
          <Select
            value={sortBy}
            onChange={(e) => updateParams({ sortBy: e.target.value, page: "1" })}
            w="auto"
          >
            <option value="createdAt">{t("repairOrders.sortByDate")}</option>
            <option value="brand">{t("repairOrderForm.brandLabel")}</option>
            <option value="model">{t("repairOrderForm.modelLabel")}</option>
            <option value="lastRepair">{t("printers.lastRepair")}</option>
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
        data={data?.printers || []}
        isLoading={isLoading}
        sortBy={sortBy as string}
        sortOrder={sortOrder}
        onSort={handleSort}
        onRowClick={(p) => navigate(`/printers/${p.id}`)}
        rowKey={(p) => p.id}
        emptyMessage={t("printers.noPrinters")}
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
    </Box>
  );
}
