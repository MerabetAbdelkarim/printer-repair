import { useState, useCallback } from "react";
import {
  Box, Button, HStack, IconButton, InputGroup, InputLeftElement, Input, Select, useMediaQuery,
} from "@chakra-ui/react";
import type { RepairOrder } from "../types";
import { FiPlus, FiSearch, FiRefreshCw } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useRepairOrdersView } from "../hooks/useRepairOrdersView";
import { useKanban } from "../hooks/useKanban";
import { repairOrderService } from "../services";
import { KanbanBoard } from "../components/KanbanBoard";
import { TableView } from "../components/TableView";
import { OrderDrawer } from "../components/OrderDrawer";
import { BoardStats } from "../components/BoardStats";
import { ViewToggle, getStoredView } from "../components/ViewToggle";
import type { ViewType } from "../components/ViewToggle";
import { RepairOrderEditModal } from "../components/RepairOrderEditModal";
import { PageHeader, LoadingState, ErrorState, ConfirmDialog } from "../components/ui";

const statusLabelKey = (s: string) => `repairOrders.status.${s}`;

const statusOptions = [
  "RECEIVED", "DIAGNOSIS", "WAITING_CUSTOMER_APPROVAL", "REPAIRING",
  "WAITING_FOR_PARTS", "TESTING", "RETURNED_FOR_REWORK",
  "READY_FOR_PICKUP", "DELIVERED", "CANCELLED", "ARCHIVED",
];

export function RepairOrdersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [view, setView] = useState<ViewType>(getStoredView);
  // Phones always get the table: the board needs drag and drop across columns that don't fit
  const [isMobile] = useMediaQuery("(max-width: 767px)", { ssr: false });
  const isBoard = !isMobile && view === "board";

  const {
    allOrders, total, totalPages, page, limit, isFetching, isPending, isError,
    error, isAdmin, searchInput, debouncedSearch, statusFilter, sortBy, sortOrder,
    handleSearchChange, handleStatusFilterChange, handleSortByChange,
    toggleSortOrder, goToPage, handleLimitChange, deleteMutation, invalidate,
  } = useRepairOrdersView(false);

  const kanbanFilters = {
    q: debouncedSearch || undefined,
    brand: undefined,
    status: statusFilter || undefined,
    dateFrom: undefined,
    dateTo: undefined,
    sortBy,
    sortOrder,
  };

  const {
    columns,
    isPending: isKanbanPending,
    isError: isKanbanError,
    error: kanbanError,
    getVisibleOrders,
    hasMore,
    loadMore,
    loadingMoreForStatus,
    deleteMutation: kanbanDeleteMutation,
    updateMutation: kanbanUpdateMutation,
    invalidate: kanbanInvalidate,
  } = useKanban(kanbanFilters, isBoard);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDrawerLoading, setIsDrawerLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<RepairOrder | null>(null);
  const [drawerOrder, setDrawerOrder] = useState<RepairOrder | null>(null);
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);

  const handleViewChange = useCallback((newView: ViewType) => {
    setView(newView);
    localStorage.setItem("repairOrdersView", newView);
  }, []);

  const handleOrderClick = useCallback(async (order: RepairOrder) => {
    setDrawerOrder(order);
    setIsDrawerOpen(true);
    setIsDrawerLoading(true);

    try {
      const detail = await repairOrderService.findById(order.id);
      setDrawerOrder(detail);
    } catch (error) {
      console.error("[RepairOrdersPage] failed to load order details", error);
    } finally {
      setIsDrawerLoading(false);
    }
  }, []);

  const handleEdit = useCallback((order: RepairOrder) => {
    setEditingOrderId(order.id);
    setDrawerOrder(null);
    setIsDrawerOpen(false);
    setIsEditOpen(true);
  }, []);

  const handleEditSuccess = () => {
    if (isBoard) {
      kanbanInvalidate();
    } else {
      invalidate();
    }
    setIsEditOpen(false);
  };

  const handleDelete = useCallback((order: RepairOrder) => {
    setSelectedOrder(order);
    setDrawerOrder(null);
    setIsDrawerOpen(false);
    setIsDeleteOpen(true);
  }, []);

  const handleKanbanStatusChange = useCallback((id: number, newStatus: string) => {
    kanbanUpdateMutation.mutate({ id, newStatus });
  }, [kanbanUpdateMutation]);

  const handleConfirmDelete = useCallback(() => {
    if (!selectedOrder) return;
    if (isBoard) {
      kanbanDeleteMutation.mutate(selectedOrder.id, {
        onSuccess: () => {
          setIsDeleteOpen(false);
          setSelectedOrder(null);
        },
      });
    } else {
      deleteMutation.mutate(selectedOrder.id, {
        onSuccess: () => {
          setIsDeleteOpen(false);
          setSelectedOrder(null);
        },
      });
    }
  }, [selectedOrder, isBoard, kanbanDeleteMutation, deleteMutation]);

  const handleRefresh = useCallback(() => {
    if (isBoard) {
      kanbanInvalidate();
    } else {
      invalidate();
    }
  }, [isBoard, kanbanInvalidate, invalidate]);

  if (isBoard && isKanbanPending) return <LoadingState />;
  if (!isBoard && isPending && !allOrders.length) return <LoadingState />;
  if (isBoard && isKanbanError) return <ErrorState message={kanbanError instanceof Error ? kanbanError.message : t("repairOrders.loadingError")} />;
  if (!isBoard && isError && !allOrders.length) return <ErrorState message={error instanceof Error ? error.message : t("repairOrders.loadingError")} />;

  return (
    <Box
      display="flex"
      flexDirection="column"
      // Desktop: the board/table fills the screen and scrolls inside; phones: the page itself scrolls
      h={isMobile ? "auto" : "calc(100vh - 64px)"}
      overflow={isMobile ? "visible" : "hidden"}
      minW={0}
    >
      <Box flexShrink={0}>
        <PageHeader
          title={t("repairOrders.title")}
          subtitle={t("repairOrders.subtitle")}
          actions={
            <HStack spacing={2}>
              {!isMobile && <ViewToggle value={view} onChange={handleViewChange} />}
              {isMobile ? (
                <IconButton aria-label={t("repairOrders.refresh")} icon={<FiRefreshCw />} variant="ghost" onClick={handleRefresh} />
              ) : (
                <Button leftIcon={<FiRefreshCw />} variant="ghost" size="sm" onClick={handleRefresh}>
                  {t("repairOrders.refresh")}
                </Button>
              )}
              {/* Phones/tablets already have intake as the big middle button of the bottom bar */}
              <Button leftIcon={<FiPlus />} colorScheme="brand" onClick={() => navigate("/repair-orders/create")} display={{ base: "none", lg: "inline-flex" }}>
                {t("repairOrders.createOrder")}
              </Button>
            </HStack>
          }
        />

        <Box mb={4}>
          <BoardStats />
        </Box>

        <HStack mb={4} spacing={{ base: 2, md: 4 }} flexWrap="wrap">
          <InputGroup maxW={{ base: "full", md: "300px" }} size={isMobile ? "md" : "sm"}>
            <InputLeftElement><FiSearch /></InputLeftElement>
            <Input placeholder={t("repairOrders.searchPlaceholder")} value={searchInput} onChange={handleSearchChange} />
          </InputGroup>

          <Select value={statusFilter} onChange={handleStatusFilterChange} w="auto" flex={{ base: 1, md: "none" }} size={isMobile ? "md" : "sm"} placeholder={t("repairOrders.allStatuses")}>
            {statusOptions.map((s) => (
              <option key={s} value={s}>{t(statusLabelKey(s))}</option>
            ))}
          </Select>

          <Select value={sortBy} onChange={(e) => handleSortByChange(e.target.value as any)} w="auto" size={isMobile ? "md" : "sm"} display={{ base: "none", md: "block" }}>
            <option value="receivedAt">{t("repairOrders.sortByDate")}</option>
            <option value="orderNumber">{t("repairOrders.sortByOrder")}</option>
            <option value="customerName">{t("repairOrders.sortByCustomer")}</option>
          </Select>

          <Button size={isMobile ? "md" : "sm"} variant="outline" onClick={toggleSortOrder} aria-label={t("repairOrders.sortByDate")}>
            {sortOrder === "asc" ? "↑ A-Z" : "↓ Z-A"}
          </Button>
        </HStack>
      </Box>

      <Box flex={1} minH={0}>
        {isBoard ? (
          <Box borderRadius="xl" p={4} h="full" overflow="hidden">
            <KanbanBoard
              columns={columns}
              getVisibleOrders={getVisibleOrders}
              hasMore={hasMore}
              onLoadMore={loadMore}
              loadingMoreForStatus={loadingMoreForStatus}
              onOrderClick={handleOrderClick}
              onStatusChange={handleKanbanStatusChange}
            />
          </Box>
        ) : (
          <TableView
            orders={allOrders}
            sortBy={sortBy} sortOrder={sortOrder} isFetching={isFetching}
            onSortByChange={handleSortByChange} onOrderClick={handleOrderClick}
            pagination={{
              page,
              totalPages,
              total,
              limit,
              onChange: goToPage,
              onLimitChange: handleLimitChange,
            }}
          />
        )}
      </Box>

      <OrderDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setIsDrawerLoading(false);
          setDrawerOrder(null);
        }}
        order={drawerOrder}
        onStatusChanged={(status) => setDrawerOrder((o) => (o ? { ...o, status } : o))}
        isAdmin={isAdmin}
        onEdit={handleEdit}
        onDelete={handleDelete}
        isLoading={isDrawerLoading}
      />

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title={t("repairOrders.deleteTitle")}
        body={t("repairOrders.deleteConfirm", { orderNumber: selectedOrder?.orderNumber })}
        isLoading={isBoard ? kanbanDeleteMutation.isPending : deleteMutation.isPending}
      />

      <RepairOrderEditModal
        isOpen={isEditOpen} onClose={() => setIsEditOpen(false)}
        orderId={editingOrderId} onSuccess={handleEditSuccess}
      />
    </Box>
  );
}
