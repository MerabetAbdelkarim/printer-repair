import { Box, HStack, IconButton, Menu, MenuButton, MenuDivider, MenuItem, MenuList, Portal, Tooltip } from "@chakra-ui/react";
import type { ReactElement } from "react";
import { FiMoreVertical } from "react-icons/fi";
import { useTranslation } from "react-i18next";

export interface RowAction {
  label: string;
  icon: ReactElement;
  onClick: () => void;
  colorScheme?: string;
}

/** The "⋮" menu: every action written out; red (destructive) ones last, after a divider */
function ActionsMenu({ actions, size }: { actions: RowAction[]; size: "sm" | "md" }) {
  const { t } = useTranslation();
  const safe = actions.filter((a) => a.colorScheme !== "red");
  const danger = actions.filter((a) => a.colorScheme === "red");
  const item = (a: RowAction) => (
    <MenuItem key={a.label} icon={a.icon} minH="44px" color={a.colorScheme === "red" ? "red.500" : undefined} onClick={a.onClick}>
      {a.label}
    </MenuItem>
  );
  return (
    <Menu placement="bottom-end" isLazy>
      <Tooltip label={t("table.actions")} isDisabled={size === "md"}>
        <MenuButton as={IconButton} aria-label={t("table.actions")} icon={<FiMoreVertical />} variant="ghost" size={size} />
      </Tooltip>
      <Portal>
        <MenuList zIndex="popover">
          {safe.map(item)}
          {safe.length > 0 && danger.length > 0 && <MenuDivider />}
          {danger.map(item)}
        </MenuList>
      </Portal>
    </Menu>
  );
}

/**
 * A table row's actions. Wide screens: icon buttons, or, with `inline`, only the first `inline` actions as
 * buttons and the rest in a "⋮" menu with their names written out (for actions an icon alone doesn't explain).
 * Phones: everything in the "⋮" menu, so nothing ends up off-screen. Clicks don't reach the row.
 */
export function RowActions({ actions, inline }: { actions: RowAction[]; inline?: number }) {
  if (actions.length === 0) return null;
  const shown = inline === undefined ? actions : actions.slice(0, inline);
  const rest = inline === undefined ? [] : actions.slice(inline);

  return (
    <Box onClick={(e) => e.stopPropagation()}>
      <HStack spacing={1} display={{ base: "none", md: "flex" }}>
        {shown.map((a) => (
          <Tooltip key={a.label} label={a.label}>
            <IconButton aria-label={a.label} icon={a.icon} size="sm" variant="ghost" colorScheme={a.colorScheme} onClick={a.onClick} />
          </Tooltip>
        ))}
        {rest.length > 0 && <ActionsMenu actions={rest} size="sm" />}
      </HStack>

      <Box display={{ base: "block", md: "none" }}>
        <ActionsMenu actions={actions} size="md" />
      </Box>
    </Box>
  );
}
