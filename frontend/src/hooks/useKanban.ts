import { useState, useCallback, useEffect } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { repairOrderService } from "../services";
import type { KanbanData, RepairOrder, KanbanColumnData } from "../types";
import { STATUS_ORDER } from "../types";
import { useTranslation } from "react-i18next";
import { useToast } from "@chakra-ui/react";
import { apiErrorMessage } from "../utils/apiError";

const CARDS_PER_PAGE = 20;
const INITIAL_LIMIT = 40;

export function useKanban(filters: {
  q?: string;
  brand?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: string;
}, enabled = true) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation();

  const [columnPages, setColumnPages] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const s of STATUS_ORDER) {
      initial[s] = 1;
    }
    return initial;
  });

  const [currentLimit, setCurrentLimit] = useState(INITIAL_LIMIT);
  const [loadingMoreForStatus, setLoadingMoreForStatus] = useState<string | null>(null);

  const queryKey = [
    "kanban",
    filters.q,
    filters.brand,
    filters.status,
    filters.dateFrom,
    filters.dateTo,
    filters.sortBy,
    filters.sortOrder,
    currentLimit,
  ];

  const { data, isFetching, isPending, isError, error } = useQuery({
    queryKey,
    queryFn: () => repairOrderService.getKanban({
      q: filters.q,
      brand: filters.brand,
      status: filters.status,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      limit: currentLimit,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
    }),
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    setColumnPages(() => {
      const next: Record<string, number> = {};
      for (const s of STATUS_ORDER) {
        next[s] = 1;
      }
      return next;
    });
    setCurrentLimit(INITIAL_LIMIT);
    setLoadingMoreForStatus(null);
  }, [filters.q, filters.brand, filters.status, filters.dateFrom, filters.dateTo, filters.sortBy, filters.sortOrder]);

  const getVisibleOrders = useCallback(
    (status: string): RepairOrder[] => {
      const col = data?.columns?.[status];
      if (!col) return [];
      const page = columnPages[status] || 1;
      return col.orders.slice(0, page * CARDS_PER_PAGE);
    },
    [data, columnPages]
  );

  const hasMore = useCallback(
    (status: string): boolean => {
      const col = data?.columns?.[status];
      if (!col) return false;
      const page = columnPages[status] || 1;
      const visibleCount = page * CARDS_PER_PAGE;
      return visibleCount < col.count;
    },
    [data, columnPages]
  );

  const loadMore = useCallback((status: string) => {
    setLoadingMoreForStatus(status);
    setColumnPages((prev) => ({
      ...prev,
      [status]: (prev[status] || 1) + 1,
    }));
  }, []);

  useEffect(() => {
    if (!data?.columns) return;
    let maxNeeded = INITIAL_LIMIT;
    for (const status of STATUS_ORDER) {
      const col = data.columns[status];
      if (!col) continue;
      const page = columnPages[status] || 1;
      const needed = page * CARDS_PER_PAGE;
      if (needed > maxNeeded) maxNeeded = needed;
    }
    if (maxNeeded > currentLimit) {
      setCurrentLimit(maxNeeded);
    }
  }, [data, columnPages, currentLimit]);

  useEffect(() => {
    if (!loadingMoreForStatus || !data?.columns) return;
    const col = data.columns[loadingMoreForStatus];
    const page = columnPages[loadingMoreForStatus] || 1;
    if (col && page * CARDS_PER_PAGE <= col.orders.length) {
      setLoadingMoreForStatus(null);
    }
  }, [data, columnPages, loadingMoreForStatus]);

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["kanban"] });
    queryClient.invalidateQueries({ queryKey: ["repair-orders-stats"] });
  }, [queryClient]);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => repairOrderService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kanban"] });
      queryClient.invalidateQueries({ queryKey: ["repair-orders-stats"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, newStatus }: { id: number; newStatus: string }) =>
      repairOrderService.update(id, { status: newStatus }),
    onMutate: async ({ id, newStatus }) => {
      await queryClient.cancelQueries({ queryKey: ["kanban"] });

      const previous = queryClient.getQueriesData({ queryKey: ["kanban"] });

      queryClient.setQueriesData({ queryKey: ["kanban"] }, (old: KanbanData | undefined) => {
        if (!old?.columns) return old;

        const newColumns = { ...old.columns };
        let movedOrder: RepairOrder | null = null;
        let sourceStatus = "";

        for (const [status, col] of Object.entries(newColumns)) {
          const idx = col.orders.findIndex((o) => o.id === id);
          if (idx !== -1) {
            sourceStatus = status;
            movedOrder = { ...col.orders[idx], status: newStatus } as RepairOrder;
            newColumns[status] = {
              ...col,
              count: col.count - 1,
              orders: col.orders.filter((o) => o.id !== id),
            };
            break;
          }
        }

        if (movedOrder && sourceStatus && newColumns[newStatus]) {
          newColumns[newStatus] = {
            ...newColumns[newStatus],
            count: newColumns[newStatus].count + 1,
            orders: [movedOrder, ...newColumns[newStatus].orders],
          };
        }

        return { columns: newColumns };
      });

      return { previous };
    },
    onSuccess: () => {
      // The board updated optimistically; the counters above it come from a separate query
      queryClient.invalidateQueries({ queryKey: ["repair-orders-stats"] });
      toast({
        title: t("repairOrders.toast.statusUpdated"),
        status: "success",
        duration: 2000,
      });
    },
    onError: (err: any, _variables: any, context: any) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      toast({
        title: t("repairOrders.toast.updateFailed"),
        description: apiErrorMessage(err, t),
        status: "error",
        duration: 4000,
      });
      queryClient.invalidateQueries({ queryKey: ["kanban"] });
    },
  });

  return {
    columns: data?.columns || ({} as Record<string, KanbanColumnData>),
    isFetching,
    isPending,
    isError,
    error,
    getVisibleOrders,
    hasMore,
    loadMore,
    loadingMoreForStatus,
    deleteMutation,
    updateMutation,
    invalidate,
  };
}
