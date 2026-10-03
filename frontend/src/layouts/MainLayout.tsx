import { Box } from "@chakra-ui/react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "../components/Sidebar";

export function MainLayout() {
  return (
    <Box display="flex">
      <Sidebar />
      <Box marginStart="260px" flex={1} p={8} minH="100vh" minW={0}>
        <Outlet />
      </Box>
    </Box>
  );
}
