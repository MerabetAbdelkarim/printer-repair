import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { repairOrderService } from "../services";
import type { RepairOrder, RepairOrderFilters } from "../types";
import { Role } from "../types";
import { useAuth } from "./useAuth";
import { useSearchParams } from "react-router-dom";

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

export type SortField = "orderNumber" | "receivedAt" | "customerName";

export function useRepairOrdersView(boardMode: boolean) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAdmin = user?.role === Role.ADMIN;

  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");

  const page = Number(searchParams.get("page") || "1");
  const limit = boardMode ? 80 : Number(searchParams.get("limit") || "10");
  const sortBy = (searchParams.get("sortBy") || "receivedAt") as SortField;
  const sortOrder = (searchParams.get("sortOrder") || "desc") as "asc" | "desc";

  const debouncedSearch = useDebounce(searchInput, 400);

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

  const filters: RepairOrderFilters = {
    q: debouncedSearch || undefined,
    status: statusFilter || undefined,
    limit,
    ...(boardMode ? {} : { page }),
    sortBy,
    sortOrder,
  };

  const queryKey: unknown[] = ["repair-orders", debouncedSearch, statusFilter, sortBy, sortOrder, boardMode ? 500 : page, limit];

  const { data, isFetching, isPending, isError, error } = useQuery({
    queryKey,
    queryFn: () => repairOrderService.findAll(filters),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const allOrders: RepairOrder[] = data?.orders || [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const deleteMutation = useMutation({
    mutationFn: (id: number) => repairOrderService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["repair-orders"] });
      queryClient.invalidateQueries({ queryKey: ["repair-orders-stats"] });
    },
  });

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["repair-orders"] });
    queryClient.invalidateQueries({ queryKey: ["repair-orders-stats"] });
  }, [queryClient]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchInput(e.target.value);
    updateParams({ q: e.target.value || undefined, page: "1" });
  }, [updateParams]);

  const handleStatusFilterChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setStatusFilter(e.target.value);
    updateParams({ status: e.target.value || undefined, page: "1" });
  }, [updateParams]);

  const handleSortByChange = useCallback((field: SortField) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (next.get("sortBy") === field) {
        next.set("sortOrder", next.get("sortOrder") === "asc" ? "desc" : "asc");
      } else {
        next.set("sortBy", field);
        next.set("sortOrder", "asc");
      }
      next.set("page", "1");
      return next;
    });
  }, [setSearchParams]);

  const toggleSortOrder = useCallback(() => {
    updateParams({ sortOrder: sortOrder === "asc" ? "desc" : "asc" });
  }, [sortOrder, updateParams]);

  const goToPage = useCallback((p: number) => {
    updateParams({ page: String(p) });
  }, [updateParams]);

  const handleLimitChange = useCallback((l: number) => {
    updateParams({ limit: String(l), page: "1" });
  }, [updateParams]);

  return {
    allOrders,
    total,
    totalPages,
    page,
    limit,
    isFetching,
    isPending,
    isError,
    error,
    isAdmin,
    searchInput,
    debouncedSearch,
    statusFilter,
    sortBy,
    sortOrder,
    handleSearchChange,
    handleStatusFilterChange,
    handleSortByChange,
    toggleSortOrder,
    goToPage,
    handleLimitChange,
    deleteMutation,
    invalidate,
  };
}
