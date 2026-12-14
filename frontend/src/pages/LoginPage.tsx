import {
  Box,
  Button,
  Container,
  Text,
  VStack,
  Input,
  FormControl,
  FormLabel,
  FormErrorMessage,
  useColorMode,
  InputGroup,
  InputLeftElement,
  IconButton,
  Alert,
  AlertIcon,
  Flex,
} from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { FiEye, FiEyeOff, FiGlobe } from "react-icons/fi";
import { BrandLogo } from "../components/BrandLogo";
import { useTranslation } from "react-i18next";

const createLoginSchema = (t: (key: string) => string) =>
  z.object({
    username: z.string().min(1, t("validation.usernameRequired")),
    password: z.string().min(1, t("validation.passwordRequired")),
  });

type LoginForm = z.infer<ReturnType<typeof createLoginSchema>>;

export function LoginPage() {
  const { t, i18n } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const { colorMode } = useColorMode();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loginSchema = createLoginSchema(t);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get("session") === "expired";

  // Switch between Arabic and English; the "nav.language" label shows the language you'd switch to.
  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === "ar" ? "en" : "ar");
  };

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    setError(null);
    try {
      await login(data);
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      const status = err?.response?.status;
      const message: string | undefined = err?.response?.data?.message;
      if (!err?.response) {
        setError(t("login.serverUnreachable"));
      } else if (status === 429) {
        setError(t("login.tooManyAttempts"));
      } else if (status === 401 && message === "Account is disabled") {
        setError(t("login.accountDisabled"));
      } else if (status === 401) {
        setError(t("login.invalidCredentials"));
      } else {
        setError(t("login.genericError"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container
      maxW="sm"
      centerContent
      justifyContent="center"
      py={4}
      // 100vh on a phone counts the hidden address bar too, so the page scrolled. svh = the visible height with the bar shown; unlike dvh it does not change while scrolling (dvh made the bars jitter)
      sx={{ minHeight: "100vh", "@supports (min-height: 100svh)": { minHeight: "100svh" } }}
    >
      <Box
        w="full"
        p={{ base: 6, md: 8 }}
        bg={colorMode === "dark" ? "gray.800" : "white"}
        borderRadius="xl"
        boxShadow="lg"
        borderWidth="1px"
        borderColor={colorMode === "dark" ? "gray.700" : "gray.100"}
      >
        <VStack spacing={6} align="stretch">
          <Flex justify="flex-end">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<FiGlobe />}
              onClick={toggleLanguage}
              color="gray.500"
            >
              {t("nav.language")}
            </Button>
          </Flex>

          <VStack spacing={1}>
            <BrandLogo h={{ base: "60px", md: "68px" }} mb={2} />
            <Text fontSize="sm" color="text.muted">
              {t("login.subtitle")}
            </Text>
          </VStack>

          {sessionExpired && !error && (
            <Alert status="info" borderRadius="md" fontSize="sm">
              <AlertIcon />
              {t("login.sessionExpired")}
            </Alert>
          )}
          {error && (
            <Alert status="error" borderRadius="md" fontSize="sm">
              <AlertIcon />
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit(onSubmit)}>
            <VStack spacing={4}>
              <FormControl isInvalid={!!errors.username}>
                <FormLabel fontSize="sm">{t("login.usernameLabel")}</FormLabel>
                <Input
                  {...register("username")}
                  placeholder={t("login.usernamePlaceholder")}
                  autoComplete="username"
                  size="lg"
                />
                <FormErrorMessage>{errors.username?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!errors.password}>
                <FormLabel fontSize="sm">{t("login.passwordLabel")}</FormLabel>
                <InputGroup size="lg">
                  <Input
                    {...register("password")}
                    type={showPassword ? "text" : "password"}
                    placeholder={t("login.passwordPlaceholder")}
                    autoComplete="current-password"
                  />
                  <InputLeftElement>
                    <IconButton
                      aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")}
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <FiEyeOff /> : <FiEye />}
                    </IconButton>
                  </InputLeftElement>
                </InputGroup>
                <FormErrorMessage>{errors.password?.message}</FormErrorMessage>
              </FormControl>

              <Button
                type="submit"
                colorScheme="brand"
                size="lg"
                w="full"
                isLoading={isLoading}
                loadingText={t("login.loading")}
              >
                {t("login.submit")}
              </Button>
            </VStack>
          </form>
        </VStack>
      </Box>
    </Container>
  );
}
