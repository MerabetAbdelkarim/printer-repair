import { useMemo } from "react";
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
  useColorMode,
  Flex,
} from "@chakra-ui/react";
import {
  FiChevronUp,
  FiChevronDown,
  FiChevronsUp,
} from "react-icons/fi";
import { RepairOrder } from "../types";
import { StatusMenu } from "./StatusMenu";
import { useTranslation } from "react-i18next";
import type { SortField } from "../hooks/useRepairOrdersView";
import { Pagination, type PaginationProps } from "./ui/Pagination";

interface TableViewProps {
  orders: RepairOrder[];
  sortBy: SortField;
  sortOrder: "asc" | "desc";
  isFetching: boolean;
  onSortByChange: (field: SortField) => void;
  onOrderClick: (order: RepairOrder) => void;
  pagination?: PaginationProps;
}

interface Column {
  field: SortField | null;
  label: string;
  sortable: boolean;
  /** Screen size from which the column shows; narrower screens fold its data into the customer cell or leave it out */
  from?: Breakpoint;
}

type Breakpoint = "md" | "lg" | "xl" | "2xl";
// Columns appear one by one as the screen widens, so the table always fits without sideways scrolling
const showFrom = (bp?: Breakpoint) => (bp ? { base: "none", [bp]: "table-cell" } : undefined);
const showBelow = (bp: Breakpoint, display = "block") => ({ base: display, [bp]: "none" });
const cellPx = { base: 3, md: 4 };

const printerName = (o: RepairOrder) => [o.printer?.brand, o.printer?.model].filter(Boolean).join(" ") || "-";

const shortOrderNumber = (n: string) => n.replace(/^[A-Z]+-\d{4}-0*/, "") || n;

export function TableView({
  orders,
  sortBy,
  sortOrder,
  isFetching,
  onSortByChange,
  onOrderClick,
  pagination,
}: TableViewProps) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();

  const headerBg = colorMode === "dark" ? "gray.800" : "gray.50";
  const rowBg = colorMode === "dark" ? "gray.900" : "white";
  const borderColor = colorMode === "dark" ? "gray.700" : "gray.200";
  const hoverBg = colorMode === "dark" ? "gray.700" : "gray.100";
  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";

  const columns: Column[] = useMemo(
    () => [
      { field: "orderNumber", label: t("repairOrders.table.orderNumber"), sortable: true },
      { field: null, label: t("repairOrders.table.customer"), sortable: false },
      { field: null, label: t("repairOrders.table.phone"), sortable: false, from: "xl" },
      { field: null, label: t("repairOrders.table.printer"), sortable: false, from: "md" },
      { field: null, label: t("repairOrders.table.serialNumber"), sortable: false, from: "2xl" },
      { field: null, label: t("repairOrders.table.status"), sortable: false },
      { field: null, label: t("repairOrders.table.technician"), sortable: false, from: "xl" },
      { field: "receivedAt", label: t("repairOrders.table.receivedDate"), sortable: true, from: "md" },
    ],
    [t]
  );

  return (
    <Flex
      direction="column"
      opacity={isFetching ? 0.6 : 1}
      transition="opacity 0.2s"
      borderRadius="lg"
      borderWidth="1px"
      borderColor={borderColor}
      overflow="hidden"
      h="full"
    >
      <Box overflowX="auto" flex="1">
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
                    key={col.label}
                    cursor={col.sortable ? "pointer" : "default"}
                    userSelect="none"
                    onClick={() => col.sortable && col.field && onSortByChange(col.field)}
                    borderColor={borderColor}
                    fontSize="xs"
                    textTransform="none"
                    color={mutedFg}
                    py={3}
                    px={cellPx}
                    display={showFrom(col.from)}
                  >
                    <HStack spacing={1} whiteSpace="nowrap">
                      <Text>{col.label}</Text>
                      {col.sortable && col.field === sortBy && (
                        sortOrder === "asc" ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />
                      )}
                      {col.sortable && col.field !== sortBy && (
                        <Box color="gray.400">
                          <FiChevronsUp size={12} />
                        </Box>
                      )}
                    </HStack>
                  </Th>
                ))}
              </Tr>
            </Thead>
            <Tbody bg={rowBg}>
              {orders.length === 0 ? (
                <Tr>
                  <Td colSpan={columns.length} textAlign="center" py={10} color={mutedFg}>
                    {t("repairOrders.table.noData")}
                  </Td>
                </Tr>
              ) : (
                orders.map((order) => (
                  <Tr
                    key={order.id}
                    bg={rowBg}
                    _hover={{ bg: hoverBg, cursor: "pointer" }}
                    onClick={() => onOrderClick(order)}
                    borderColor={borderColor}
                  >
                    <Td borderColor={borderColor} py={2.5} px={cellPx}>
                      <Text fontFamily="mono" fontWeight="medium" fontSize="sm" whiteSpace="nowrap" title={order.orderNumber}>
                        {/* Until there is room for it, just the order's sequence (PR-2026-000581 → #581) */}
                        <Box as="span" display={{ base: "none", "2xl": "inline" }}>{order.orderNumber}</Box>
                        <Box as="span" display={showBelow("2xl", "inline")}>#{shortOrderNumber(order.orderNumber)}</Box>
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={cellPx}>
                      {/* The name wraps instead of being cut: on a narrow phone it is the one thing to read */}
                      <Text fontSize="sm">{order.customer.fullName}</Text>
                      {/* Phones have no printer column, so the printer sits under the customer */}
                      <Text fontSize="xs" color={mutedFg} display={showBelow("md")}>
                        {printerName(order)}
                      </Text>
                      {/* Until the phone column shows, the phone sits under the customer */}
                      <Text fontSize="xs" color={mutedFg} dir="ltr" textAlign="start" display={{ base: "none", md: "block", xl: "none" }}>
                        {order.customer.phone}
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={cellPx} display={showFrom("xl")}>
                      <Text fontSize="sm" color={mutedFg} whiteSpace="nowrap">
                        {order.customer.phone}
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={cellPx} display={showFrom("md")}>
                      <Text fontSize="sm" noOfLines={1}>{printerName(order)}</Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={cellPx} display={showFrom("2xl")}>
                      <Text fontSize="sm" color={mutedFg}>
                        {order.printer?.serialNumber || "-"}
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={cellPx}>
                      <StatusMenu order={order} size="sm" />
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={cellPx} display={showFrom("xl")}>
                      <Text fontSize="sm" color={mutedFg} noOfLines={1}>
                        {order.createdByUser.fullName}
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={cellPx} display={showFrom("md")}>
                      <Text fontSize="sm" color={mutedFg} whiteSpace="nowrap">
                        {new Date(order.receivedAt).toLocaleDateString()}
                      </Text>
                    </Td>
                  </Tr>
                ))
              )}
            </Tbody>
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
