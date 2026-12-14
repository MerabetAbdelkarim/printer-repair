import { Box, Button, Container, Text, VStack, Alert, AlertIcon, useColorMode } from "@chakra-ui/react";
import { Navigate, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { ChangePasswordForm } from "../components/ChangePasswordForm";

// Shown after logging in with a temporary password; the server refuses every other request until it is changed
export function ChangePasswordRequiredPage() {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  const navigate = useNavigate();
  const { isAuthenticated, user, markPasswordChanged, logout } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleSuccess = () => {
    markPasswordChanged();
    navigate("/dashboard", { replace: true });
  };

  return (
    <Container maxW="sm" centerContent justifyContent="center" py={4} sx={{ minHeight: "100vh", "@supports (min-height: 100dvh)": { minHeight: "100dvh" } }}>
      <Box
        w="full"
        p={8}
        bg={colorMode === "dark" ? "gray.800" : "white"}
        borderRadius="xl"
        boxShadow="lg"
        borderWidth="1px"
        borderColor={colorMode === "dark" ? "gray.700" : "gray.100"}
      >
        <VStack spacing={6} align="stretch">
          <VStack spacing={1}>
            <Text fontSize="2xl" fontWeight="bold" color="brand.500">
              {t("forcePassword.title")}
            </Text>
            <Text fontSize="sm" color="gray.500">
              {user?.fullName}
            </Text>
          </VStack>

          <Alert status="warning" borderRadius="md" fontSize="sm">
            <AlertIcon />
            {t("forcePassword.explanation")}
          </Alert>

          <Box>
            <ChangePasswordForm onSuccess={handleSuccess} submitFullWidth />
          </Box>

          <Button variant="ghost" size="sm" onClick={() => { logout(); navigate("/login", { replace: true }); }}>
            {t("forcePassword.logout")}
          </Button>
        </VStack>
      </Box>
    </Container>
  );
}
