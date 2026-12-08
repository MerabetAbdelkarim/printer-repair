import { useEffect } from "react";
import { Box, Drawer, DrawerOverlay, DrawerContent, useDisclosure, useColorMode } from "@chakra-ui/react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar, SidebarContent, MobileTopBar, SIDEBAR_WIDTH } from "../components/Sidebar";
import { OfflineNotice } from "../offline/OfflineNotice";

export function MainLayout() {
  const menu = useDisclosure();
  const { colorMode } = useColorMode();
  const location = useLocation();

  // Close the mobile menu whenever the page changes
  useEffect(() => {
    menu.onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return (
    <Box>
      <Sidebar />
      <MobileTopBar onOpenMenu={menu.onOpen} />

      <Drawer isOpen={menu.isOpen} onClose={menu.onClose} placement="start">
        <DrawerOverlay />
        <DrawerContent maxW={SIDEBAR_WIDTH} bg={colorMode === "dark" ? "gray.900" : "white"}>
          <SidebarContent onNavigate={menu.onClose} />
        </DrawerContent>
      </Drawer>

      <Box marginStart={{ base: 0, lg: SIDEBAR_WIDTH }} p={{ base: 4, md: 6, lg: 8 }} minH="100vh" minW={0}>
        <OfflineNotice />
        <Outlet />
      </Box>
    </Box>
  );
}
