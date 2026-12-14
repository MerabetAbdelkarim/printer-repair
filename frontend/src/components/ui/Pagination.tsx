import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { HStack, Text, IconButton, Select, useColorMode, useTheme, Button } from "@chakra-ui/react";
import {
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
} from "react-icons/fi";

export interface PaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  limit?: number;
  onChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  limitOptions?: number[];
}

export function Pagination({
  page,
  totalPages,
  total,
  limit = 10,
  onChange,
  onLimitChange,
  limitOptions = [10, 25, 50, 100],
}: PaginationProps) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  const { direction } = useTheme();
  const isRtl = direction === "rtl";
  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";

  // Every hook must run on every render — keep this useCallback ABOVE the early return below,
  // otherwise a render with total === 0 (e.g. an empty search result) runs one hook fewer than
  // the previous render and React throws error #300 ("Rendered fewer hooks than expected").
  const getPageNumbers = useCallback(() => {
    const pages: (number | "...")[] = [];
    const delta = 1;

    const rangeStart = Math.max(2, page - delta);
    const rangeEnd = Math.min(totalPages - 1, page + delta);

    pages.push(1);
    if (rangeStart > 2) pages.push("...");
    for (let i = rangeStart; i <= rangeEnd; i++) pages.push(i);
    if (rangeEnd < totalPages - 1) pages.push("...");
    if (totalPages > 1) pages.push(totalPages);

    return pages;
  }, [page, totalPages]);

  if (total !== undefined && total === 0) return null;

  const startItem = total !== undefined ? (page - 1) * limit + 1 : 0;
  const endItem = total !== undefined ? Math.min(page * limit, total) : 0;

  const rtlIconStyle = isRtl ? { transform: "scaleX(-1)" } as React.CSSProperties : undefined;

  return (
    <HStack justify="space-between" mt={4} px={1} flexWrap="wrap" gap={2}>
      <HStack spacing={2}>
        {total !== undefined && (
          <Text fontSize="sm" color={mutedFg} whiteSpace="nowrap">
            {t("pagination.showing", { from: startItem, to: endItem, total })}
          </Text>
        )}
        {onLimitChange && (
          <HStack spacing={1} display={{ base: "none", md: "flex" }}>
            <Text fontSize="xs" color={mutedFg}>
              {t("pagination.rows")}
            </Text>
            <Select
              size="xs"
              w="auto"
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              aria-label={t("pagination.rowsPerPage")}
            >
              {limitOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </HStack>
        )}
      </HStack>

      <HStack spacing={1}>
        <IconButton
          aria-label={t("pagination.first")}
          display={{ base: "none", md: "inline-flex" }}
          icon={<FiChevronsLeft style={rtlIconStyle} />}
          size="sm"
          variant="ghost"
          isDisabled={page <= 1}
          onClick={() => onChange(1)}
          tabIndex={0}
        />
        <IconButton
          aria-label={t("pagination.previous")}
          minW={{ base: "44px", md: 8 }}
          h={{ base: "44px", md: 8 }}
          icon={<FiChevronLeft style={rtlIconStyle} />}
          size="sm"
          variant="ghost"
          isDisabled={page <= 1}
          onClick={() => onChange(page - 1)}
          tabIndex={0}
        />

        {/* Phones: just "page / pages" between the arrows instead of a row of numbers */}
        <Text display={{ base: "block", md: "none" }} fontSize="sm" px={2} whiteSpace="nowrap">
          {page} / {totalPages}
        </Text>

        {getPageNumbers().map((p, idx) =>
          p === "..." ? (
            <Text key={`ellipsis-${idx}`} fontSize="sm" color={mutedFg} px={1} display={{ base: "none", md: "block" }}>
              ...
            </Text>
          ) : (
            <Button
              key={p}
              aria-label={`Page ${p}`}
              size="sm"
              variant={p === page ? "solid" : "ghost"}
              colorScheme={p === page ? "brand" : undefined}
              onClick={() => onChange(p as number)}
              tabIndex={0}
              isDisabled={p === page}
              // The current page is disabled (nothing to do) but must stay fully coloured, not faded
              _disabled={{ opacity: 1, cursor: "default" }}
              aria-current={p === page ? "page" : undefined}
              display={{ base: "none", md: "inline-flex" }}
            >
              {p}
            </Button>
          )
        )}

        <IconButton
          aria-label={t("pagination.next")}
          minW={{ base: "44px", md: 8 }}
          h={{ base: "44px", md: 8 }}
          icon={<FiChevronRight style={rtlIconStyle} />}
          size="sm"
          variant="ghost"
          isDisabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          tabIndex={0}
        />
        <IconButton
          aria-label={t("pagination.last")}
          display={{ base: "none", md: "inline-flex" }}
          icon={<FiChevronsRight style={rtlIconStyle} />}
          size="sm"
          variant="ghost"
          isDisabled={page >= totalPages}
          onClick={() => onChange(totalPages)}
          tabIndex={0}
        />
      </HStack>
    </HStack>
  );
}
