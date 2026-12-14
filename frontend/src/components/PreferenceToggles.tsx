import {
  Box, Button, Flex, HStack, Icon, IconButton, Menu, MenuButton, MenuItemOption, MenuList, MenuOptionGroup,
  Portal, Text, Tooltip, useColorMode,
} from "@chakra-ui/react";
import { FiChevronDown, FiGlobe, FiMoon, FiSun } from "react-icons/fi";
import { useTranslation } from "react-i18next";

/** Each language written in its own script, so anyone can find theirs whatever the current language is */
const LANGUAGES = [
  { code: "ar", name: "العربية" },
  { code: "en", name: "English" },
];

/**
 * Language dropdown: shows the current language; the list marks it with a check.
 * inDialog: inside a drawer/modal the list must not be portaled out of the dialog's focus trap.
 */
export function LanguageMenu({ inDialog = false, placement = "top-start", full = false }: {
  inDialog?: boolean;
  placement?: "top-start" | "bottom-end";
  full?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const current = LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0]!;

  const list = (
    <MenuList minW={full ? "0" : "160px"} zIndex="popover">
      <MenuOptionGroup type="radio" value={current.code} onChange={(v) => i18n.changeLanguage(v as string)}>
        {LANGUAGES.map((l) => (
          <MenuItemOption key={l.code} value={l.code} minH="44px" lang={l.code}>
            {l.name}
          </MenuItemOption>
        ))}
      </MenuOptionGroup>
    </MenuList>
  );

  return (
    <Menu placement={placement} isLazy matchWidth={full}>
      <MenuButton
        as={Button}
        variant="outline"
        h="40px"
        flex={full ? 1 : undefined}
        leftIcon={<FiGlobe />}
        rightIcon={<FiChevronDown />}
        aria-label={`${t("prefs.language")}: ${current.name}`}
        fontWeight="medium"
        textAlign="start"
      >
        {current.name}
      </MenuButton>
      {inDialog ? list : <Portal>{list}</Portal>}
    </Menu>
  );
}

/** One button that flips light/dark; the icon shows the current mode and the label says what a tap does */
export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const { t } = useTranslation();
  const { colorMode, toggleColorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const action = isDark ? t("prefs.switchToLight") : t("prefs.switchToDark");

  if (withLabel) {
    return (
      <Button variant="outline" h="40px" leftIcon={isDark ? <FiMoon /> : <FiSun />} onClick={toggleColorMode} aria-label={action} title={action}>
        {isDark ? t("prefs.dark") : t("prefs.light")}
      </Button>
    );
  }
  return (
    <Tooltip label={action}>
      <IconButton variant="outline" h="40px" w="40px" icon={isDark ? <FiMoon /> : <FiSun />} onClick={toggleColorMode} aria-label={action} />
    </Tooltip>
  );
}

/** The single row at the bottom of the side menu / "More" sheet: [🌐 العربية ▾] [☀] */
export function PreferenceBar({ inDialog = false }: { inDialog?: boolean }) {
  return (
    <HStack spacing={2} px={2}>
      <LanguageMenu inDialog={inDialog} full />
      <ThemeToggle />
    </HStack>
  );
}

/** Settings page: each preference as a card with a title, a short hint and its control */
/** Card look shared by every row of the settings page (same border, lift and height as the app's other cards) */
export const SETTINGS_ROW = {
  px: 4,
  py: 3,
  minH: "68px",
  bg: "white",
  borderWidth: "1px",
  borderColor: "gray.200",
  borderRadius: "xl",
  boxShadow: "card",
  _dark: { bg: "gray.800", borderColor: "gray.700", boxShadow: "none" },
} as const;

export function PreferenceRows() {
  const { t } = useTranslation();
  const rows = [
    { icon: FiSun, title: t("prefs.theme"), hint: t("prefs.themeHint"), control: <ThemeToggle withLabel /> },
    { icon: FiGlobe, title: t("prefs.language"), hint: t("prefs.languageHint"), control: <LanguageMenu placement="bottom-end" /> },
  ];
  return (
    <>
      {rows.map((r) => (
        <Flex key={r.title} align="center" gap={3} {...SETTINGS_ROW}>
          <Icon as={r.icon} boxSize={5} color="brand.500" flexShrink={0} />
          <Box flex={1} minW={0}>
            <Text fontWeight="medium">{r.title}</Text>
            <Text fontSize="sm" color="text.subtle">{r.hint}</Text>
          </Box>
          {r.control}
        </Flex>
      ))}
    </>
  );
}
