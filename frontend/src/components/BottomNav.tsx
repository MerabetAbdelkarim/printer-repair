import { Box, Flex, Text, useColorMode } from "@chakra-ui/react";
import { Global } from "@emotion/react";
import type { IconType } from "react-icons";
import { FiBookOpen, FiHome, FiMenu, FiPlus, FiTool } from "react-icons/fi";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

/** Height of the bar itself; the phone's home-indicator area is added on top of it */
export const BOTTOM_NAV_HEIGHT = "64px";
/** Space taken at the bottom of the screen on phones/tablets, 0 on desktop; other fixed/sticky things sit above it */
export const BOTTOM_NAV_SPACE = "var(--app-bottom-nav, 0px)";

const INTAKE_PATH = "/repair-orders/create";
/** Pages the bar links to directly; the "More" sheet leaves them out */
export const BOTTOM_NAV_PATHS = ["/dashboard", "/repair-orders", "/customers"];

interface Item {
  label: string;
  icon: IconType;
  to?: string;
  isActive: boolean;
  onClick?: () => void;
}

/**
 * App-style navigation bar fixed at the bottom of the screen below the desktop breakpoint,
 * with intake as the big middle button. "More" opens the full menu (printers, invoices, settings, logout...).
 */
export function BottomNav({ onOpenMore, isMoreOpen }: { onOpenMore: () => void; isMoreOpen: boolean }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const muted = isDark ? "gray.400" : "gray.500";

  const at = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
  const onIntake = pathname === INTAKE_PATH;

  const side = (items: Item[]) =>
    items.map((item) => (
      <Flex
        key={item.label}
        as={item.to ? RouterLink : "button"}
        {...(item.to ? { to: item.to } : { type: "button", onClick: item.onClick })}
        aria-current={item.isActive ? "page" : undefined}
        flex={1}
        direction="column"
        align="center"
        justify="center"
        gap={0.5}
        h="full"
        color={item.isActive ? "brand.500" : muted}
        fontWeight={item.isActive ? "bold" : "medium"}
        _active={{ bg: isDark ? "gray.800" : "gray.50" }}
        sx={{ WebkitTapHighlightColor: "transparent" }}
      >
        <item.icon size={22} />
        <Text fontSize="11px" lineHeight="short" noOfLines={1}>
          {item.label}
        </Text>
      </Flex>
    ));

  return (
    <>
      {/* Publishes the bar's height so the page, the connection strip and sticky buttons stay above it */}
      <Global
        styles={{
          "@media (max-width: 991.98px)": {
            ":root": { "--app-bottom-nav": `calc(${BOTTOM_NAV_HEIGHT} + env(safe-area-inset-bottom, 0px))` },
          },
        }}
      />
      <Flex
        as="nav"
        aria-label={t("nav.mainMenu")}
        display={{ base: "flex", lg: "none" }}
        position="fixed"
        insetInline={0}
        bottom={0}
        zIndex="sticky"
        h={BOTTOM_NAV_SPACE}
        pb="env(safe-area-inset-bottom, 0px)"
        bg={isDark ? "gray.900" : "white"}
        borderTopWidth="1px"
        borderColor={isDark ? "gray.700" : "gray.200"}
        boxShadow="0 -2px 10px rgba(0,0,0,0.05)"
        align="stretch"
      >
        {side([
          { label: t("nav.home"), icon: FiHome, to: "/dashboard", isActive: at("/dashboard") },
          { label: t("nav.orders"), icon: FiTool, to: "/repair-orders", isActive: at("/repair-orders") && !onIntake },
        ])}

        {/* Same column layout as the other items so its label lines up with theirs; only the round button rises above the bar */}
        <Flex
          as={RouterLink}
          to={INTAKE_PATH}
          aria-label={t("nav.intake")}
          aria-current={onIntake ? "page" : undefined}
          flex={1}
          direction="column"
          align="center"
          justify="center"
          gap={0.5}
          h="full"
          color={onIntake ? "brand.500" : muted}
          fontWeight={onIntake ? "bold" : "medium"}
          role="group"
          sx={{ WebkitTapHighlightColor: "transparent" }}
        >
          <Box position="relative" w="22px" h="22px">
            <Box
              position="absolute"
              left="50%"
              bottom="3px"
              transform="translateX(-50%)"
              w="52px"
              h="52px"
              borderRadius="full"
              bg="brand.500"
              color="white"
              display="flex"
              alignItems="center"
              justifyContent="center"
              boxShadow="0 4px 12px rgba(79,70,229,0.45)"
              borderWidth="4px"
              borderColor={isDark ? "gray.900" : "white"}
              transition="transform 0.1s"
              _groupActive={{ transform: "translateX(-50%) scale(0.95)" }}
            >
              <FiPlus size={26} />
            </Box>
          </Box>
          <Text fontSize="11px" lineHeight="short" noOfLines={1}>
            {t("nav.intake")}
          </Text>
        </Flex>

        {side([
          { label: t("nav.customers"), icon: FiBookOpen, to: "/customers", isActive: at("/customers") },
          { label: t("nav.more"), icon: FiMenu, onClick: onOpenMore, isActive: isMoreOpen },
        ])}
      </Flex>
    </>
  );
}
