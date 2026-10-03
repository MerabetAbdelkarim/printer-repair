import { useCallback } from "react";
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
  const { colorMode } = useColorMode();
  const { direction } = useTheme();
  const isRtl = direction === "rtl";
  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";

  if (total !== undefined && total === 0) return null;

  const startItem = total !== undefined ? (page - 1) * limit + 1 : 0;
  const endItem = total !== undefined ? Math.min(page * limit, total) : 0;

  const rtlIconStyle = isRtl ? { transform: "scaleX(-1)" } as React.CSSProperties : undefined;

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

  return (
    <HStack justify="space-between" mt={4} px={1} flexWrap="wrap" gap={2}>
      <HStack spacing={2}>
        {total !== undefined && (
          <Text fontSize="sm" color={mutedFg} whiteSpace="nowrap">
            Showing {startItem}–{endItem} of {total} records
          </Text>
        )}
        {onLimitChange && (
          <HStack spacing={1}>
            <Text fontSize="xs" color={mutedFg}>
              Rows:
            </Text>
            <Select
              size="xs"
              w="auto"
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              aria-label="Rows per page"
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
          aria-label="First page"
          icon={<FiChevronsLeft style={rtlIconStyle} />}
          size="sm"
          variant="ghost"
          isDisabled={page <= 1}
          onClick={() => onChange(1)}
          tabIndex={0}
        />
        <IconButton
          aria-label="Previous page"
          icon={<FiChevronLeft style={rtlIconStyle} />}
          size="sm"
          variant="ghost"
          isDisabled={page <= 1}
          onClick={() => onChange(page - 1)}
          tabIndex={0}
        />

        {getPageNumbers().map((p, idx) =>
          p === "..." ? (
            <Text key={`ellipsis-${idx}`} fontSize="sm" color={mutedFg} px={1}>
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
            >
              {p}
            </Button>
          )
        )}

        <IconButton
          aria-label="Next page"
          icon={<FiChevronRight style={rtlIconStyle} />}
          size="sm"
          variant="ghost"
          isDisabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          tabIndex={0}
        />
        <IconButton
          aria-label="Last page"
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
