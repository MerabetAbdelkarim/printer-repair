import { Box, Flex, Text, useColorMode } from "@chakra-ui/react";
import { Global } from "@emotion/react";
import type { ReactNode } from "react";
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
  // Calm grey for idle items, saturated brand blue for the open page (bottom-bar design spec)
  const muted = isDark ? "gray.400" : "gray.500";
  const activeFg = isDark ? "brand.400" : "brand.500";
  const activeBg = isDark ? "#0B2C4D" : "#E0F2FE";

  const at = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
  const onIntake = pathname === INTAKE_PATH;
  // Pages reached through the "More" sheet (printers, invoices, settings...) light up "More", so the bar always shows where you are
  const onMorePage = !onIntake && !BOTTOM_NAV_PATHS.some(at);

  /** Icon above label inside a soft capsule; the intake button uses the same box so all labels line up */
  const capsule = (icon: ReactNode, label: string, active: boolean) => (
    <Flex
      direction="column"
      align="center"
      gap="2px"
      px={3}
      py="4px"
      borderRadius="xl"
      bg={active ? activeBg : "transparent"}
      transition="background 0.15s"
    >
      {icon}
      <Text fontSize="11px" lineHeight="short" noOfLines={1}>
        {label}
      </Text>
    </Flex>
  );

  const side = (items: Item[]) =>
    items.map((item) => (
      <Flex
        key={item.label}
        as={item.to ? RouterLink : "button"}
        {...(item.to ? { to: item.to } : { type: "button", onClick: item.onClick })}
        aria-current={item.isActive ? "page" : undefined}
        position="relative"
        flex={1}
        align="center"
        justify="center"
        h="full"
        color={item.isActive ? activeFg : muted}
        fontWeight={item.isActive ? "semibold" : "medium"}
        sx={{ WebkitTapHighlightColor: "transparent" }}
      >
        {/* Short bar on the top edge: "you are here" at a glance */}
        {item.isActive && (
          <Box
            position="absolute"
            top={0}
            left="50%"
            transform="translateX(-50%)"
            w="36px"
            h="3px"
            borderBottomRadius="full"
            bg={activeFg}
          />
        )}
        {capsule(<item.icon size={22} />, item.label, item.isActive)}
      </Flex>
    ));

  return (
    <>
      {/* Publishes the bar's height so the page, the connection strip and sticky buttons stay above it */}
      <Global
        styles={{
          "@media (max-width: 991.98px)": {
            ":root": {
              "--app-bottom-nav": `calc(${BOTTOM_NAV_HEIGHT} + env(safe-area-inset-bottom, 0px))`,
            },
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
          {
            label: t("nav.home"),
            icon: FiHome,
            to: "/dashboard",
            isActive: at("/dashboard"),
          },
          {
            label: t("nav.orders"),
            icon: FiTool,
            to: "/repair-orders",
            isActive: at("/repair-orders") && !onIntake,
          },
        ])}

        {/* Same column layout as the other items so its label lines up with theirs; only the round button rises above the bar */}
        <Flex
          as={RouterLink}
          to={INTAKE_PATH}
          aria-label={t("nav.intake")}
          aria-current={onIntake ? "page" : undefined}
          flex={1}
          align="center"
          justify="center"
          h="full"
          color={onIntake ? (isDark ? "accent.400" : "accent.600") : muted}
          fontWeight={onIntake ? "bold" : "medium"}
          role="group"
          sx={{ WebkitTapHighlightColor: "transparent" }}
        >
          {capsule(
            <Box position="relative" w="22px" h="22px">
              <Box
                position="absolute"
                left="50%"
                bottom="3px"
                transform="translateX(-50%)"
                w="52px"
                h="52px"
                borderRadius="full"
                // Orange of the brand kit: the shop's main action stands out from the blue navigation
                bg={isDark ? "accent.400" : "accent.500"}
                color="white"
                display="flex"
                alignItems="center"
                justifyContent="center"
                boxShadow="0 4px 12px rgba(245,130,32,0.45)"
                borderWidth="4px"
                borderColor={isDark ? "gray.900" : "white"}
                transition="transform 0.1s"
                _groupActive={{ transform: "translateX(-50%) scale(0.95)" }}
              >
                <FiPlus size={26} />
              </Box>
            </Box>,
            t("nav.intake"),
            false,
          )}
        </Flex>

        {side([
          {
            label: t("nav.customers"),
            icon: FiBookOpen,
            to: "/customers",
            isActive: at("/customers"),
          },
          {
            label: t("nav.more"),
            icon: FiMenu,
            onClick: onOpenMore,
            isActive: isMoreOpen || onMorePage,
          },
        ])}
      </Flex>
    </>
  );
}
