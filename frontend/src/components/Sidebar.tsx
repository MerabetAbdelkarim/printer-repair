import { Box, Flex, Text, VStack, Button, useColorMode, IconButton } from "@chakra-ui/react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Role } from "../types";
import { FiSun, FiMoon, FiHome, FiUsers, FiSettings, FiLogOut, FiGlobe, FiBookOpen, FiTool, FiPrinter, FiFileText, FiMenu } from "react-icons/fi";
import { useTranslation } from "react-i18next";

export const SIDEBAR_WIDTH = "260px";

// Navigation, user box and language switch; shared by the fixed desktop sidebar and the mobile drawer
export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const location = useLocation();
  const { colorMode, toggleColorMode } = useColorMode();

  const isActive = (path: string) => location.pathname.startsWith(path);

  const navItems = [
    { label: t("nav.dashboard"), path: "/dashboard", icon: FiHome, show: true },
    { label: t("nav.workers"), path: "/workers", icon: FiUsers, show: user?.role === Role.ADMIN },
    { label: t("nav.customers"), path: "/customers", icon: FiBookOpen, show: true },
    { label: t("nav.printers"), path: "/printers", icon: FiPrinter, show: true },
    { label: t("nav.repairOrders"), path: "/repair-orders", icon: FiTool, show: true },
    { label: t("nav.invoices"), path: "/invoices", icon: FiFileText, show: true },
    { label: t("nav.settings"), path: "/settings", icon: FiSettings, show: true },
  ];

  const toggleLanguage = () => {
    const newLang = i18n.language === "ar" ? "en" : "ar";
    i18n.changeLanguage(newLang);
  };

  return (
    <Flex direction="column" h="full" p={4}>
      <Flex align="center" justify="space-between" mb={8} px={2}>
        <Text fontSize="xl" fontWeight="bold" color="brand.500">
          {t("login.title")}
        </Text>
        <IconButton
          aria-label={t("nav.themeToggle")}
          variant="ghost"
          size="sm"
          onClick={toggleColorMode}
        >
          {colorMode === "dark" ? <FiSun /> : <FiMoon />}
        </IconButton>
      </Flex>

      <VStack spacing={1} align="stretch" flex={1}>
        {navItems
          .filter((item) => item.show)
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

      <Box borderTop="1px" borderColor={colorMode === "dark" ? "gray.700" : "gray.200"} pt={4}>
        <Flex align="center" px={2} mb={3}>
          <Box
            w={8}
            h={8}
            borderRadius="full"
            bg="brand.500"
            display="flex"
            alignItems="center"
            justifyContent="center"
            color="white"
            fontWeight="bold"
            fontSize="sm"
            marginEnd={3}
          >
            {user?.fullName.charAt(0).toUpperCase()}
          </Box>
          <Box>
            <Text fontSize="sm" fontWeight="medium">
              {user?.fullName}
            </Text>
            <Text fontSize="xs" color="gray.500">
              {user?.role === Role.ADMIN ? t("role.admin") : t("role.worker")}
            </Text>
          </Box>
        </Flex>
        <Button
          variant="ghost"
          colorScheme="red"
          leftIcon={<FiLogOut />}
          onClick={logout}
          w="full"
          justifyContent="flex-start"
          size="md"
          mb={2}
        >
          {t("nav.logout")}
        </Button>
        <Button
          variant="outline"
          colorScheme="brand"
          leftIcon={<FiGlobe />}
          onClick={toggleLanguage}
          w="full"
          justifyContent="flex-start"
          size="md"
        >
          {t("nav.language")}
        </Button>
      </Box>
    </Flex>
  );
}

// Fixed sidebar on large screens only; smaller screens use MobileTopBar + drawer (see MainLayout)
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

export function MobileTopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  return (
    <Flex
      display={{ base: "flex", lg: "none" }}
      align="center"
      gap={2}
      px={4}
      py={2}
      position="sticky"
      top="env(safe-area-inset-top, 0px)"
      zIndex="sticky"
      bg={colorMode === "dark" ? "gray.900" : "white"}
      borderBottom="1px"
      borderColor={colorMode === "dark" ? "gray.700" : "gray.200"}
    >
      <IconButton aria-label={t("nav.openMenu")} icon={<FiMenu />} variant="ghost" onClick={onOpenMenu} />
      <Text fontSize="lg" fontWeight="bold" color="brand.500">
        {t("login.title")}
      </Text>
    </Flex>
  );
}
