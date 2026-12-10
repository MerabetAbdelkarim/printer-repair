import { Box, Flex, Text, VStack, Button, useColorMode, IconButton, Tooltip, useDisclosure } from "@chakra-ui/react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Role } from "../types";
import { FiHome, FiSettings, FiLogOut, FiBookOpen, FiTool, FiPrinter, FiFileText } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { InstallAppButton } from "../pwa/InstallAppButton";
import { PreferenceBar } from "./PreferenceToggles";
import { ConfirmDialog } from "./ui";

export const SIDEBAR_WIDTH = "260px";

// Navigation, user box and language switch; shared by the fixed desktop sidebar and the phone "More" sheet.
// The sheet passes hidePaths so it doesn't repeat what the bottom bar already shows.
// variant "sheet" (phone): labeled language/theme rows and a full-width logout button.
export function SidebarContent({ onNavigate, hidePaths = [], variant = "sidebar" }: {
  onNavigate?: () => void;
  hidePaths?: string[];
  variant?: "sidebar" | "sheet";
}) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const logoutConfirm = useDisclosure();
  const location = useLocation();
  const { colorMode } = useColorMode();
  const isSheet = variant === "sheet";
  const divider = colorMode === "dark" ? "gray.700" : "gray.200";

  const isActive = (path: string) => location.pathname.startsWith(path);

  const navItems = [
    { label: t("nav.dashboard"), path: "/dashboard", icon: FiHome, show: true },
    { label: t("nav.customers"), path: "/customers", icon: FiBookOpen, show: true },
    { label: t("nav.printers"), path: "/printers", icon: FiPrinter, show: true },
    { label: t("nav.repairOrders"), path: "/repair-orders", icon: FiTool, show: true },
    { label: t("nav.invoices"), path: "/invoices", icon: FiFileText, show: true },
    { label: t("nav.settings"), path: "/settings", icon: FiSettings, show: true },
  ];

  return (
    <Flex direction="column" h="full" p={4}>
      <Flex align="center" justify="space-between" mb={{ base: 4, lg: 8 }} px={2}>
        <Text fontSize="xl" fontWeight="bold" color="brand.500">
          {t("login.title")}
        </Text>
      </Flex>

      <VStack spacing={1} align="stretch" flex={1}>
        {navItems
          .filter((item) => item.show && !hidePaths.includes(item.path))
          .map((item) => (
            <Button
              key={item.path}
              as={RouterLink}
              to={item.path}
              variant={isActive(item.path) ? "solid" : "ghost"}
              colorScheme={isActive(item.path) ? "brand" : "gray"}
              justifyContent="flex-start"
              leftIcon={<item.icon />}
              size="md"
              px={4}
              onClick={onNavigate}
            >
              {item.label}
            </Button>
          ))}
      </VStack>

      <Box borderTop="1px" borderColor={divider} pt={4}>
        <InstallAppButton />
        {isSheet ? (
          // Phone sheet: preferences row, then the user, then logout last so it isn't hit by accident
          <>
            <Box pb={3}>
              <PreferenceBar inDialog />
            </Box>
            <Box borderTop="1px" borderColor={divider} pt={3}>
              <Flex align="center" px={2} gap={3}>
          <Box
            w={8}
            h={8}
            flexShrink={0}
            borderRadius="full"
            bg="brand.500"
            display="flex"
            alignItems="center"
            justifyContent="center"
            color="white"
            fontWeight="bold"
            fontSize="sm"
          >
            {user?.fullName.charAt(0).toUpperCase()}
          </Box>
          <Box flex={1} minW={0}>
            <Text fontSize="sm" fontWeight="medium" noOfLines={1}>
              {user?.fullName}
            </Text>
            <Text fontSize="xs" color="gray.500">
              {user?.role === Role.ADMIN ? t("role.admin") : t("role.worker")}
            </Text>
          </Box>
          {!isSheet && (
            <Tooltip label={t("nav.logout")}>
              <IconButton aria-label={t("nav.logout")} icon={<FiLogOut />} variant="ghost" colorScheme="red" onClick={logoutConfirm.onOpen} />
            </Tooltip>
          )}
        </Flex>
              <Button
                variant="ghost"
                colorScheme="red"
                leftIcon={<FiLogOut />}
                onClick={logoutConfirm.onOpen}
                w="full"
                justifyContent="flex-start"
                size="md"
                mt={2}
              >
                {t("nav.logout")}
              </Button>
            </Box>
          </>
        ) : (
          // Desktop: preferences row, then the user with a logout icon
          <>
            <Box pb={3}>
              <PreferenceBar />
            </Box>
            <Box borderTop="1px" borderColor={divider} pt={3}>
        <Flex align="center" px={2} gap={3}>
          <Box
            w={8}
            h={8}
            flexShrink={0}
            borderRadius="full"
            bg="brand.500"
            display="flex"
            alignItems="center"
            justifyContent="center"
            color="white"
            fontWeight="bold"
            fontSize="sm"
          >
            {user?.fullName.charAt(0).toUpperCase()}
          </Box>
          <Box flex={1} minW={0}>
            <Text fontSize="sm" fontWeight="medium" noOfLines={1}>
              {user?.fullName}
            </Text>
            <Text fontSize="xs" color="gray.500">
              {user?.role === Role.ADMIN ? t("role.admin") : t("role.worker")}
            </Text>
          </Box>
          {!isSheet && (
            <Tooltip label={t("nav.logout")}>
              <IconButton aria-label={t("nav.logout")} icon={<FiLogOut />} variant="ghost" colorScheme="red" onClick={logoutConfirm.onOpen} />
            </Tooltip>
          )}
        </Flex>
            </Box>
          </>
        )}
      </Box>

      <ConfirmDialog
        isOpen={logoutConfirm.isOpen}
        onClose={logoutConfirm.onClose}
        onConfirm={() => { logoutConfirm.onClose(); logout(); }}
        title={t("logoutConfirm.title")}
        body={t("logoutConfirm.body")}
        confirmLabel={t("nav.logout")}
      />
    </Flex>
  );
}

// Fixed sidebar on large screens only; smaller screens use MobileTopBar + BottomNav, whose "More" opens this content in a sheet (see MainLayout)
export function Sidebar() {
  const { colorMode } = useColorMode();
  return (
    <Box
      as="nav"
      display={{ base: "none", lg: "block" }}
      w={SIDEBAR_WIDTH}
      h="100vh"
      bg={colorMode === "dark" ? "gray.900" : "white"}
      borderInlineEnd="1px"
      borderColor={colorMode === "dark" ? "gray.700" : "gray.200"}
      position="fixed"
      insetInlineStart={0}
      top={0}
    >
      <SidebarContent />
    </Box>
  );
}

export function MobileTopBar() {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  return (
    <Flex
      display={{ base: "flex", lg: "none" }}
      align="center"
      gap={2}
      px={4}
      h="52px"
      position="sticky"
      top="env(safe-area-inset-top, 0px)"
      zIndex="sticky"
      bg={colorMode === "dark" ? "gray.900" : "white"}
      borderBottom="1px"
      borderColor={colorMode === "dark" ? "gray.700" : "gray.200"}
    >
      <Text fontSize="lg" fontWeight="bold" color="brand.500">
        {t("login.title")}
      </Text>
    </Flex>
  );
}
