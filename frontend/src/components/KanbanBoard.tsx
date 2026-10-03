import React, { useMemo, useCallback, useState, useRef, useEffect, memo } from "react";
import {
  Box,
  Text,
  HStack,
  VStack,
  useColorMode,
  useMediaQuery,
  Badge,
  useToast,
  Select,
  usePrefersReducedMotion,
  Button,
} from "@chakra-ui/react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
  type DragEndEvent,
  type DragStartEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  RepairOrder,
  KanbanColumnData,
  STATUS_TRANSITIONS,
  STATUS_COLORS,
  STATUS_ORDER,
  RepairOrderStatus,
} from "../types";
import { useTranslation } from "react-i18next";
import { FiPrinter, FiChevronDown } from "react-icons/fi";

interface KanbanBoardProps {
  columns: Record<string, KanbanColumnData>;
  getVisibleOrders: (status: string) => RepairOrder[];
  hasMore: (status: string) => boolean;
  onLoadMore: (status: string) => void;
  loadingMoreForStatus: string | null;
  onOrderClick: (order: RepairOrder) => void;
  onPrintReceipt: (order: RepairOrder) => void;
  onStatusChange: (id: number, newStatus: string) => void;
  isUpdating?: boolean;
}

const statusLabelKey = (s: string) => `repairOrders.status.${s}`;

const mutedFgDark = "gray.400";
const mutedFgLight = "gray.500";

const KanbanCard = memo(function KanbanCard({
  order,
  onOrderClick,
  onPrintReceipt,
}: {
  order: RepairOrder;
  onOrderClick: (order: RepairOrder) => void;
  onPrintReceipt: (order: RepairOrder) => void;
}) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: String(order.id),
    data: { order },
  });

  const borderColor = STATUS_COLORS[order.status] || "gray.400";
  const bgColor = colorMode === "dark" ? "#2D3748" : "#FFFFFF";
  const hoverBg = colorMode === "dark" ? "gray.600" : "gray.50";
  const mutedFg = colorMode === "dark" ? mutedFgDark : mutedFgLight;
  const statusColorScheme = (borderColor.split(".")[0] === "orange" ? "orange" : borderColor.split(".")[0]) as any;

  const dragStyle: React.CSSProperties = {
    transform: transform ? CSS.Translate.toString(transform) : undefined,
    opacity: isDragging ? 0.3 : 1,
    boxShadow: isDragging
      ? "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)"
      : "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
    zIndex: isDragging ? 99 : 1,
    backgroundColor: bgColor,
    position: "relative",
  };

  return (
    <Box
      ref={setNodeRef}
      style={dragStyle}
      {...attributes}
      {...listeners}
      borderLeft="4px solid"
      borderLeftColor={borderColor}
      borderRadius="lg"
      p={3.5}
      cursor={isDragging ? "grabbing" : "grab"}
      _hover={!isDragging ? { bg: hoverBg, boxShadow: "md", transform: "translateY(-2px)" } : undefined}
      onClick={() => onOrderClick(order)}
      role="button"
      tabIndex={0}
      w="full"
      transition="background-color 0.15s, box-shadow 0.15s"
    >
      <VStack spacing={2} align="stretch">
        <HStack justify="space-between">
          <Text fontWeight="bold" fontSize="sm" fontFamily="mono">
            {order.orderNumber}
          </Text>
          <Box
            as="button"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              onPrintReceipt(order);
            }}
            color="gray.400"
            _hover={{ color: "brand.500" }}
          >
            <FiPrinter size={12} />
          </Box>
        </HStack>

        <Text fontSize="sm" fontWeight="medium" noOfLines={1}>
          {order.customer.fullName}
        </Text>

        {order.printer && (
          <Text fontSize="xs" color={mutedFg} noOfLines={1}>
            {order.printer.brand} {order.printer.model}
          </Text>
        )}

        <Text fontSize="xs" color={mutedFg}>
          {order.customer.phone}
        </Text>

        <HStack justify="space-between" fontSize="xs" color={mutedFg}>
          <Text>{new Date(order.receivedAt).toLocaleDateString()}</Text>
          <Text noOfLines={1}>{order.createdByUser.fullName}</Text>
        </HStack>

        <Box>
          <Badge colorScheme={statusColorScheme} fontSize="xs" variant="subtle">
            {t(statusLabelKey(order.status))}
          </Badge>
        </Box>
      </VStack>
    </Box>
  );
});

function ActiveCard({ order }: { order: RepairOrder }) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  const prefersReducedMotion = usePrefersReducedMotion();
  const borderColor = STATUS_COLORS[order.status] || "gray.400";
  const bgColor = colorMode === "dark" ? "gray.600" : "white";
  const mutedFg = colorMode === "dark" ? mutedFgDark : mutedFgLight;
  const statusColorScheme = (borderColor.split(".")[0] === "orange" ? "orange" : borderColor.split(".")[0]) as any;

  return (
    <Box
      bg={bgColor}
      borderLeft="4px solid"
      borderLeftColor={borderColor}
      borderRadius="lg"
      boxShadow="dark-lg"
      p={3.5}
      w="280px"
      transform={prefersReducedMotion ? undefined : "scale(1.04)"}
      transition={prefersReducedMotion ? "none" : "transform 200ms ease"}
      style={{ pointerEvents: "none" }}
    >
      <VStack spacing={2} align="stretch">
        <Text fontWeight="bold" fontSize="sm" fontFamily="mono">
          {order.orderNumber}
        </Text>
        <Text fontSize="sm" fontWeight="medium" noOfLines={1}>
          {order.customer.fullName}
        </Text>
        {order.printer && (
          <Text fontSize="xs" color={mutedFg} noOfLines={1}>
            {order.printer.brand} {order.printer.model}
          </Text>
        )}
        <Text fontSize="xs" color={mutedFg}>
          {order.customer.phone}
        </Text>
        <Box>
          <Badge colorScheme={statusColorScheme} fontSize="xs" variant="subtle">
            {t(statusLabelKey(order.status))}
          </Badge>
        </Box>
      </VStack>
    </Box>
  );
}

const KanbanColumn = memo(function KanbanColumn({
  status,
  count,
  orders,
  hasMore,
  isLoadingMore,
  onLoadMore,
  onOrderClick,
  onPrintReceipt,
  activeOrderStatus,
}: {
  status: string;
  count: number;
  orders: RepairOrder[];
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  onOrderClick: (order: RepairOrder) => void;
  onPrintReceipt: (order: RepairOrder) => void;
  activeOrderStatus?: string | null;
}) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  const prefersReducedMotion = usePrefersReducedMotion();
  const { setNodeRef, isOver } = useDroppable({ id: status });

  const isValidTarget = activeOrderStatus
    ? (STATUS_TRANSITIONS[activeOrderStatus] ?? []).includes(status)
    : true;
  const isDragActive = activeOrderStatus != null;

  const columnBg = isOver && isValidTarget
    ? (colorMode === "dark" ? "gray.700" : "brand.50")
    : (colorMode === "dark" ? "gray.800" : "gray.50");
  const headerBorder = colorMode === "dark" ? "gray.600" : "gray.200";
  const borderColor = isOver && isValidTarget
    ? "brand.400"
    : isOver && !isValidTarget && isDragActive
      ? "red.300"
      : (colorMode === "dark" ? "gray.600" : "gray.200");
  const borderWidth = isOver && isValidTarget ? "2px" : "1px";
  const boxShadow = isOver && isValidTarget ? "md" : "none";
  const mutedFg = colorMode === "dark" ? mutedFgDark : mutedFgLight;

  const statusColor = STATUS_COLORS[status] || "gray.500";
  const statusColorScheme = (statusColor.split(".")[0] === "orange" ? "orange" : statusColor.split(".")[0]) as any;

  const baseTransition = prefersReducedMotion ? "none" : "background-color 0.2s, border-color 0.2s, border-width 0.2s, box-shadow 0.2s";

  return (
    <Box
      ref={setNodeRef}
      bg={columnBg}
      borderRadius="xl"
      display="flex"
      flexDirection="column"
      borderWidth={borderWidth}
      borderColor={borderColor}
      boxShadow={boxShadow}
      transition={baseTransition}
      h="full"
      overflow="hidden"
      cursor={isOver && !isValidTarget && isDragActive ? "not-allowed" : "default"}
    >
      <Box
        p={3}
        borderBottom="1px solid"
        borderColor={headerBorder}
        flexShrink={0}
        position="sticky"
        top={0}
        bg={columnBg}
        zIndex={1}
        transition={prefersReducedMotion ? "none" : "background-color 0.2s"}
      >
        <HStack justify="space-between">
          <HStack spacing={2}>
            <Box w={2.5} h={2.5} borderRadius="full" bg={statusColor} />
            <Text fontWeight="bold" fontSize="sm">
              {t(statusLabelKey(status))}
            </Text>
          </HStack>
          <HStack spacing={2}>
            {isOver && isValidTarget && (
              <Badge colorScheme="green" fontSize="xs" variant="solid" borderRadius="full" px={2}>
                {t("repairOrders.table.dropHere")}
              </Badge>
            )}
            <Badge
              fontSize="xs"
              borderRadius="full"
              px={2}
              colorScheme={statusColorScheme}
            >
              {count}
            </Badge>
          </HStack>
        </HStack>
      </Box>

      <Box flex={1} overflowY="auto" p={2} minH={0}>
        <VStack spacing={2.5} align="stretch">
          {orders.map((order) => (
            <KanbanCard
              key={order.id}
              order={order}
              onOrderClick={onOrderClick}
              onPrintReceipt={onPrintReceipt}
            />
          ))}
        </VStack>
        {hasMore && (
          <Button
            size="xs"
            variant="ghost"
            width="full"
            mt={2}
            rightIcon={isLoadingMore ? undefined : <FiChevronDown />}
            isLoading={isLoadingMore}
            onClick={onLoadMore}
            color={mutedFg}
            _hover={{ color: "brand.500", bg: colorMode === "dark" ? "gray.700" : "gray.100" }}
          >
            {isLoadingMore
              ? t("repairOrders.loading")
              : t("repairOrders.loadMore", { current: orders.length, total: count })}
          </Button>
        )}
        {orders.length === 0 && (
          <Box
            h="80px"
            display="flex"
            alignItems="center"
            justifyContent="center"
            borderRadius="lg"
            border="2px dashed"
            borderColor={
              isOver && isValidTarget
                ? "brand.400"
                : isOver && isDragActive
                  ? "red.300"
                  : (colorMode === "dark" ? "gray.600" : "gray.200")
            }
            bg={
              isOver && isValidTarget
                ? (colorMode === "dark" ? "gray.700" : "brand.50")
                : "transparent"
            }
            transition={prefersReducedMotion ? "none" : "all 0.2s"}
            transform={
              isOver && isValidTarget && !prefersReducedMotion
                ? "scale(1.02)"
                : "scale(1)"
            }
          >
            <Text
              fontSize="xs"
              color={isOver && isValidTarget ? "brand.500" : mutedFg}
              fontWeight={isOver && isValidTarget ? "bold" : "normal"}
            >
              {isDragActive && orders.length === 0
                ? t("repairOrders.table.dropHere")
                : t("repairOrders.table.noData")}
            </Text>
          </Box>
        )}
      </Box>
    </Box>
  );
});

export function KanbanBoard({
  columns,
  getVisibleOrders,
  hasMore,
  onLoadMore,
  loadingMoreForStatus,
  onOrderClick,
  onPrintReceipt,
  onStatusChange,
}: KanbanBoardProps) {
  const toast = useToast();
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  const [isMobile] = useMediaQuery("(max-width: 767px)");
  const [activeOrder, setActiveOrder] = useState<RepairOrder | null>(null);
  const [mobileStatus, setMobileStatus] = useState<string>(RepairOrderStatus.RECEIVED);
  const boardRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef<number | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor)
  );

  const ordersMap = useMemo(() => {
    const map = new Map<string, RepairOrder>();
    for (const status of STATUS_ORDER) {
      const visible = getVisibleOrders(status);
      for (const order of visible) {
        map.set(String(order.id), order);
      }
    }
    return map;
  }, [getVisibleOrders]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    try {
      const order = event.active.data.current?.order as RepairOrder;
      if (order) {
        setActiveOrder(order);
      }
    } catch (e) {
      console.error("[KanbanBoard] handleDragStart:", e);
    }
  }, []);

  const handleDragMove = useCallback(() => {}, []);
  const handleDragOver = useCallback((_event: DragOverEvent) => {}, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      try {
        const { active, over } = event;
        const draggedOrder = active.data.current?.order as RepairOrder | undefined;

        setActiveOrder(null);

        if (!over || !draggedOrder) return;

        const overOrder = ordersMap.get(over.id as string);
        const targetStatus = overOrder
          ? overOrder.status
          : STATUS_ORDER.includes(over.id as RepairOrderStatus)
            ? (over.id as string)
            : null;

        if (!targetStatus || targetStatus === draggedOrder.status) return;

        const validNextStatuses = STATUS_TRANSITIONS[draggedOrder.status];
        if (!validNextStatuses || !validNextStatuses.includes(targetStatus)) {
          toast({
            title: t("repairOrders.toast.invalidTransition"),
            description: `${t(statusLabelKey(draggedOrder.status))} → ${t(statusLabelKey(targetStatus))}`,
            status: "warning",
            duration: 3000,
          });
          return;
        }

        onStatusChange(draggedOrder.id, targetStatus);
      } catch (e) {
        console.error("[KanbanBoard] handleDragEnd:", e);
      }
    },
    [ordersMap, onStatusChange, toast, t]
  );

  useEffect(() => {
    if (!activeOrder || !boardRef.current) return;

    const board = boardRef.current;

    const onPointerMove = (e: PointerEvent) => {
      if (autoScrollRef.current) {
        cancelAnimationFrame(autoScrollRef.current);
      }

      autoScrollRef.current = requestAnimationFrame(() => {
        const rect = board.getBoundingClientRect();
        const x = e.clientX;
        const edgeSize = 100;
        const maxSpeed = 25;

        const distanceFromLeftEdge = x - rect.left;
        const distanceFromRightEdge = rect.right - x;

        let speed = 0;
        if (distanceFromLeftEdge < edgeSize) {
          const t = 1 - distanceFromLeftEdge / edgeSize;
          speed = -maxSpeed * t * t;
        } else if (distanceFromRightEdge < edgeSize) {
          const t = 1 - distanceFromRightEdge / edgeSize;
          speed = maxSpeed * t * t;
        }

        if (speed !== 0) {
          board.scrollLeft += speed;
        }
      });
    };

    document.addEventListener("pointermove", onPointerMove);

    return () => {
      document.removeEventListener("pointermove", onPointerMove);
      if (autoScrollRef.current) {
        cancelAnimationFrame(autoScrollRef.current);
      }
    };
  }, [activeOrder]);

  if (isMobile && !activeOrder) {
    return (
      <Box>
        <Select
          value={mobileStatus}
          onChange={(e) => setMobileStatus(e.target.value)}
          mb={4}
          size="sm"
        >
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {t(statusLabelKey(s))} ({columns[s]?.count || 0})
            </option>
          ))}
        </Select>
        <VStack spacing={3} align="stretch">
          {getVisibleOrders(mobileStatus).map((order) => (
            <KanbanCard
              key={order.id}
              order={order}
              onOrderClick={onOrderClick}
              onPrintReceipt={onPrintReceipt}
            />
          ))}
          {hasMore(mobileStatus) && (
            <Button
              size="xs"
              variant="ghost"
              width="full"
              rightIcon={loadingMoreForStatus === mobileStatus ? undefined : <FiChevronDown />}
              isLoading={loadingMoreForStatus === mobileStatus}
              onClick={() => onLoadMore(mobileStatus)}
            >
              {loadingMoreForStatus === mobileStatus
                ? t("repairOrders.loading")
                : t("repairOrders.loadMore", {
                    current: getVisibleOrders(mobileStatus).length,
                    total: columns[mobileStatus]?.count || 0,
                  })}
            </Button>
          )}
        </VStack>
      </Box>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <Box
        ref={boardRef}
        overflowX="auto"
        overflowY="hidden"
        h="full"
        css={{
          "&::-webkit-scrollbar": { height: "8px" },
          "&::-webkit-scrollbar-track": { background: "transparent" },
          "&::-webkit-scrollbar-thumb": {
            background: colorMode === "dark" ? "#4a5568" : "#cbd5e0",
            borderRadius: "4px",
          },
        }}
      >
        <HStack spacing={4} align="stretch" h="full" minW="fit-content" px={1}>
          {STATUS_ORDER.map((status) => (
            <Box key={status} h="full" minW="280px" maxW="280px">
              <KanbanColumn
                status={status}
                count={columns[status]?.count || 0}
                orders={getVisibleOrders(status)}
                hasMore={hasMore(status)}
                isLoadingMore={loadingMoreForStatus === status}
                onLoadMore={() => onLoadMore(status)}
                onOrderClick={onOrderClick}
                onPrintReceipt={onPrintReceipt}
                activeOrderStatus={activeOrder?.status}
              />
            </Box>
          ))}
        </HStack>
      </Box>

      <DragOverlay>
        {activeOrder ? <ActiveCard order={activeOrder} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
