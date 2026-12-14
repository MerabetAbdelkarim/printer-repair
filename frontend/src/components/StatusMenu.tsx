import { useState } from "react";
import {
  Box, Button, Flex, Menu, MenuButton, MenuItem, MenuList, Portal, Text,
} from "@chakra-ui/react";
import { FiChevronDown } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { RepairOrderStatus, STATUS_COLORS, STATUS_TRANSITIONS } from "../types";
import { useOrderStatus } from "../hooks/useOrderStatus";
import { ConfirmDialog } from "./ui";

interface StatusMenuProps {
  order: { id: number; orderNumber?: string; status: string };
  /** "md" for the order page and side panel, "sm" inside table rows */
  size?: "sm" | "md";
  onChanged?: (status: string) => void;
  /** Inside a drawer/modal the list must stay in the dialog, or its focus trap and aria-hidden shut it out */
  inDialog?: boolean;
}

const scheme = (status: string) => (STATUS_COLORS[status] || "gray.500").split(".")[0];

/**
 * The order's status as a colored button; tapping it lists only the moves the shop allows
 * from the current status. Final statuses (cancelled, archived) show as a plain badge.
 */
export function StatusMenu({ order, size = "md", onChanged, inDialog = false }: StatusMenuProps) {
  const { t } = useTranslation();
  const mutation = useOrderStatus();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const next = STATUS_TRANSITIONS[order.status] ?? [];
  const label = t(`repairOrders.status.${order.status}`);

  const change = (status: string) =>
    mutation.mutate(
      { id: order.id, status },
      {
        onSuccess: () => {
          setConfirmCancel(false);
          onChanged?.(status);
        },
      },
    );

  const list = (
    <MenuList zIndex="popover" minW="220px">
      <Text px={3} pt={1} pb={2} fontSize="xs" color="gray.500">
        {t("statusMenu.moveTo")}
      </Text>
      {next.map((s) => (
        <MenuItem
          key={s}
          minH="44px"
          color={s === RepairOrderStatus.CANCELLED ? "red.500" : undefined}
          icon={<Box w={2.5} h={2.5} borderRadius="full" bg={STATUS_COLORS[s] || "gray.500"} />}
          onClick={() => (s === RepairOrderStatus.CANCELLED ? setConfirmCancel(true) : change(s))}
        >
          {t(`repairOrders.status.${s}`)}
        </MenuItem>
      ))}
    </MenuList>
  );

  // One pill shape for every status, editable or not, so a column of them lines up
  const c = scheme(order.status);
  const pill = {
    // A bit taller on phones so the finger hits it; desktop rows keep the compact height
    h: size === "sm" ? { base: "36px", md: "32px" } : "38px",
    minW: size === "sm" ? "136px" : "152px",
    px: 3,
    gap: 2,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "flex-start",
    borderRadius: "full",
    borderWidth: "1px",
    borderColor: `${c}.200`,
    bg: `${c}.50`,
    color: `${c}.800`,
    fontSize: size === "sm" ? "xs" : "sm",
    fontWeight: "semibold",
    whiteSpace: "nowrap" as const,
    _dark: { bg: `${c}.900`, color: `${c}.100`, borderColor: `${c}.700` },
  };
  const dot = <Box as="span" w={2} h={2} flexShrink={0} borderRadius="full" bg={STATUS_COLORS[order.status] || "gray.500"} />;

  if (next.length === 0) {
    return (
      <Box {...pill}>
        {dot}
        <Text as="span">{label}</Text>
      </Box>
    );
  }

  return (
    // Rows and cards open the order on click; picking a status must not do that too (the menu is portaled, but React events still bubble here)
    <Box display="inline-block" onClick={(e) => e.stopPropagation()}>
      <Menu placement="bottom-start" isLazy>
        <MenuButton
          as={Button}
          {...pill}
          _hover={{ bg: `${c}.100`, _dark: { bg: `${c}.800` } }}
          _active={{ bg: `${c}.100`, _dark: { bg: `${c}.800` } }}
          isLoading={mutation.isPending}
          aria-label={t("statusMenu.change", { status: label })}
          title={t("statusMenu.change", { status: label })}
        >
          <Flex as="span" align="center" gap={2} w="full">
            {dot}
            <Text as="span" flex={1} textAlign="start">{label}</Text>
            <Box as={FiChevronDown} boxSize={3.5} opacity={0.7} flexShrink={0} />
          </Flex>
        </MenuButton>
        {inDialog ? list : <Portal>{list}</Portal>}
      </Menu>

      <ConfirmDialog
        isOpen={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() => change(RepairOrderStatus.CANCELLED)}
        title={t("statusMenu.cancelTitle")}
        body={t("statusMenu.cancelBody", { orderNumber: order.orderNumber ?? "" })}
        confirmLabel={t("statusMenu.cancelConfirm")}
        cancelLabel={t("statusMenu.keep")}
        isLoading={mutation.isPending}
      />
    </Box>
  );
}
