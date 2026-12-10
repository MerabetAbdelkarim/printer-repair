import { Box, HStack, IconButton, Menu, MenuButton, MenuItem, MenuList, Portal, Tooltip } from "@chakra-ui/react";
import type { ReactElement } from "react";
import { FiMoreVertical } from "react-icons/fi";
import { useTranslation } from "react-i18next";

export interface RowAction {
  label: string;
  icon: ReactElement;
  onClick: () => void;
  colorScheme?: string;
}

/**
 * A table row's actions: separate icon buttons on wide screens, one "⋮" button with a menu on phones,
 * so the actions never end up off-screen. Clicks don't reach the row (which opens the item).
 */
export function RowActions({ actions }: { actions: RowAction[] }) {
  const { t } = useTranslation();
  if (actions.length === 0) return null;

  return (
    <Box onClick={(e) => e.stopPropagation()}>
      <HStack spacing={1} display={{ base: "none", md: "flex" }}>
        {actions.map((a) => (
          <Tooltip key={a.label} label={a.label}>
            <IconButton aria-label={a.label} icon={a.icon} size="sm" variant="ghost" colorScheme={a.colorScheme} onClick={a.onClick} />
          </Tooltip>
        ))}
      </HStack>

      <Box display={{ base: "block", md: "none" }}>
        <Menu placement="bottom-end" isLazy>
          <MenuButton as={IconButton} aria-label={t("table.actions")} icon={<FiMoreVertical />} variant="ghost" size="md" />
          <Portal>
            <MenuList zIndex="popover">
              {actions.map((a) => (
                <MenuItem
                  key={a.label}
                  icon={a.icon}
                  minH="44px"
                  color={a.colorScheme === "red" ? "red.500" : undefined}
                  onClick={a.onClick}
                >
                  {a.label}
                </MenuItem>
              ))}
            </MenuList>
          </Portal>
        </Menu>
      </Box>
    </Box>
  );
}
