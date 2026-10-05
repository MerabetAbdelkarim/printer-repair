import { useCallback } from "react";
import {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Box,
  Text,
  HStack,
  Skeleton,
  useColorMode,
  Flex,
} from "@chakra-ui/react";
import { FiChevronUp, FiChevronDown } from "react-icons/fi";
import { Pagination, type PaginationProps } from "../ui/Pagination";
import { useTranslation } from "react-i18next";

export interface Column<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render: (item: T) => React.ReactNode;
  width?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  isFetching?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSort?: (key: string) => void;
  onRowClick?: (item: T) => void;
  emptyMessage?: string;
  rowKey: (item: T) => string | number;
  skeletonRows?: number;
  pagination?: PaginationProps;
}

function TableSkeleton({ columns, rowCount }: { columns: number; rowCount: number }) {
  return (
    <Tbody>
      {Array.from({ length: rowCount }, (_, i) => (
        <Tr key={i}>
          {Array.from({ length: columns }, (_, j) => (
            <Td key={j}>
              <Skeleton height="20px" borderRadius="md" />
            </Td>
          ))}
        </Tr>
      ))}
    </Tbody>
  );
}

function EmptyRow({ columns, message }: { columns: number; message: string }) {
  return (
    <Tbody>
      <Tr>
        <Td colSpan={columns} textAlign="center" py={12}>
          <Text fontSize="sm">{message}</Text>
        </Td>
      </Tr>
    </Tbody>
  );
}

export function DataTable<T>({
  columns,
  data,
  isLoading,
  isFetching,
  sortBy,
  sortOrder,
  onSort,
  onRowClick,
  emptyMessage,
  rowKey,
  skeletonRows = 10,
  pagination,
}: DataTableProps<T>) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";
  const borderColor = colorMode === "dark" ? "gray.700" : "gray.200";
  const hoverBg = colorMode === "dark" ? "gray.700" : "gray.50";
  const headerBg = colorMode === "dark" ? "gray.800" : "gray.50";

  const renderSortIcon = useCallback(
    (colKey: string) => {
      if (!onSort) return null;
      if (sortBy !== colKey) return null;
      return sortOrder === "asc" ? (
        <FiChevronUp size={14} />
      ) : (
        <FiChevronDown size={14} />
      );
    },
    [onSort, sortBy, sortOrder]
  );

  const colCount = columns.length;

  return (
    <Flex
      direction="column"
      opacity={isFetching && !isLoading ? 0.6 : 1}
      transition="opacity 0.2s"
      borderRadius="lg"
      borderWidth="1px"
      borderColor={borderColor}
      overflow="hidden"
    >
      <Box overflowX="auto" flex="1" maxH="500px">
        <Box maxH="inherit" overflowY="auto">
          <Table variant="simple" size="sm">
            <Thead
              bg={headerBg}
              position="sticky"
              top={0}
              zIndex={1}
            >
              <Tr>
                {columns.map((col) => (
                  <Th
                    key={col.key}
                    cursor={col.sortable && onSort ? "pointer" : "default"}
                    userSelect="none"
                    onClick={() => col.sortable && onSort && onSort(col.key)}
                    borderColor={borderColor}
                    fontSize="xs"
                    textTransform="none"
                    color={mutedFg}
                    py={3}
                    w={col.width}
                  >
                    <HStack spacing={1}>
                      <Text>{col.label}</Text>
                      {renderSortIcon(col.key)}
                    </HStack>
                  </Th>
                ))}
              </Tr>
            </Thead>
            {isLoading ? (
              <TableSkeleton columns={colCount} rowCount={skeletonRows} />
            ) : data.length === 0 ? (
              <EmptyRow columns={colCount} message={emptyMessage ?? t("table.noData")} />
            ) : (
              <Tbody>
                {data.map((item) => (
                  <Tr
                    key={rowKey(item)}
                    _hover={onRowClick ? { bg: hoverBg, cursor: "pointer" } : { bg: hoverBg }}
                    onClick={() => onRowClick?.(item)}
                    borderColor={borderColor}
                  >
                    {columns.map((col) => (
                      <Td key={col.key} borderColor={borderColor} py={2.5}>
                        {col.render(item)}
                      </Td>
                    ))}
                  </Tr>
                ))}
              </Tbody>
            )}
          </Table>
        </Box>
      </Box>

      {pagination && (
        <Box
          borderTopWidth="1px"
          borderTopColor={borderColor}
          bg={headerBg}
          px={4}
          py={2}
        >
          <Pagination {...pagination} />
        </Box>
      )}
    </Flex>
  );
}
