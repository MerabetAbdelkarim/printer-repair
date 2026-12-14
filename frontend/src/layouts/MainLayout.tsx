import { useEffect } from "react";
import { Box, Drawer, DrawerOverlay, DrawerContent, useDisclosure, useColorMode } from "@chakra-ui/react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar, SidebarContent, MobileTopBar, SIDEBAR_WIDTH } from "../components/Sidebar";
import { BottomNav, BOTTOM_NAV_PATHS, BOTTOM_NAV_SPACE } from "../components/BottomNav";
import { OfflineNotice } from "../offline/OfflineNotice";

export function MainLayout() {
  const more = useDisclosure();
  const { colorMode } = useColorMode();
  const location = useLocation();

  // Close the "More" sheet whenever the page changes
  useEffect(() => {
    more.onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return (
    <Box>
      <Sidebar />
      <MobileTopBar />

      {/* "More" on the bottom bar: the full menu as a sheet rising from the bottom */}
      <Drawer isOpen={more.isOpen} onClose={more.onClose} placement="bottom">
        <DrawerOverlay />
        <DrawerContent
          bg={colorMode === "dark" ? "gray.900" : "white"}
          borderTopRadius="2xl"
          maxH="85vh"
          overflowY="auto"
          pb="env(safe-area-inset-bottom, 0px)"
        >
          <SidebarContent onNavigate={more.onClose} hidePaths={BOTTOM_NAV_PATHS} variant="sheet" />
        </DrawerContent>
      </Drawer>

      <Box
        marginStart={{ base: 0, lg: SIDEBAR_WIDTH }}
        p={{ base: 4, md: 6, lg: 8 }}
        // Keep the end of every page clear of the bottom bar on phones
        pb={{ base: `calc(${BOTTOM_NAV_SPACE} + 16px)`, md: `calc(${BOTTOM_NAV_SPACE} + 24px)`, lg: 8 }}
        // Visible screen height (svh): 100vh also counts the phone address bar and made short pages scroll; svh, unlike dvh, stays fixed while the address bar slides away, so the bars do not jitter
        sx={{ minHeight: "100vh", "@supports (min-height: 100svh)": { minHeight: "100svh" } }}
        minW={0}
      >
        <OfflineNotice />
        <Outlet />
      </Box>

      <BottomNav onOpenMore={more.onOpen} isMoreOpen={more.isOpen} />
    </Box>
  );
}
