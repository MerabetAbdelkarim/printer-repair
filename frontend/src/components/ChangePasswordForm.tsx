import { useState } from "react";
import {
  VStack, Button, FormControl, FormLabel, Input, FormErrorMessage, Alert, AlertIcon,
  InputGroup, InputLeftElement, IconButton,
} from "@chakra-ui/react";
import { useForm, UseFormRegisterReturn } from "react-hook-form";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { authService } from "../services";
import { useTranslation } from "react-i18next";
import { apiErrorMessage } from "../utils/apiError";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "validation.currentPasswordRequired"),
  newPassword: z.string().min(6, "validation.passwordMin"),
  confirmPassword: z.string().min(1, "validation.confirmPasswordRequired"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "validation.passwordsMismatch",
  path: ["confirmPassword"],
});

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

// Password input with its own show/hide toggle (same look as the login page)
function PasswordInput({ registration, placeholder, autoComplete }: {
  registration: UseFormRegisterReturn;
  placeholder: string;
  autoComplete: string;
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <InputGroup>
      <Input
        {...registration}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
      />
      <InputLeftElement>
        <IconButton
          aria-label={visible ? t("login.hidePassword") : t("login.showPassword")}
          variant="ghost"
          size="sm"
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <FiEyeOff /> : <FiEye />}
        </IconButton>
      </InputLeftElement>
    </InputGroup>
  );
}

interface ChangePasswordFormProps {
  onSuccess?: () => void;
  submitFullWidth?: boolean;
}

export function ChangePasswordForm({ onSuccess, submitFullWidth }: ChangePasswordFormProps) {
  const { t } = useTranslation();
  const [success, setSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
  });

  const mutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      authService.changePassword(data.currentPassword, data.newPassword),
    onSuccess: () => {
      setSuccess(t("settings.passwordChanged"));
      reset();
      onSuccess?.();
    },
    onError: () => {
      setSuccess(null);
    },
  });

  const onSubmit = (data: ChangePasswordValues) => {
    setSuccess(null);
    mutation.mutate({
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    });
  };

  return (
    <>
      {success && (
        <Alert status="success" borderRadius="md" mb={4}>
          <AlertIcon />
          {success}
        </Alert>
      )}

      {mutation.isError && (
        <Alert status="error" borderRadius="md" mb={4}>
          <AlertIcon />
          {(mutation.error as any)?.response?.status === 429
            ? t("login.tooManyAttempts")
            : apiErrorMessage(mutation.error, t) || t("customerForm.generalError")}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        <VStack spacing={4} align="stretch">
          <FormControl isInvalid={!!errors.currentPassword}>
            <FormLabel fontSize="sm">{t("settings.currentPasswordLabel")}</FormLabel>
            <PasswordInput
              registration={register("currentPassword")}
              autoComplete="current-password"
              placeholder={t("settings.currentPasswordPlaceholder")}
            />
            <FormErrorMessage>{t(errors.currentPassword?.message ?? "")}</FormErrorMessage>
          </FormControl>

          <FormControl isInvalid={!!errors.newPassword}>
            <FormLabel fontSize="sm">{t("settings.newPasswordLabel")}</FormLabel>
            <PasswordInput
              registration={register("newPassword")}
              autoComplete="new-password"
              placeholder={t("settings.newPasswordPlaceholder")}
            />
            <FormErrorMessage>{t(errors.newPassword?.message ?? "")}</FormErrorMessage>
          </FormControl>

          <FormControl isInvalid={!!errors.confirmPassword}>
            <FormLabel fontSize="sm">{t("settings.confirmPasswordLabel")}</FormLabel>
            <PasswordInput
              registration={register("confirmPassword")}
              autoComplete="new-password"
              placeholder={t("settings.confirmPasswordPlaceholder")}
            />
            <FormErrorMessage>{t(errors.confirmPassword?.message ?? "")}</FormErrorMessage>
          </FormControl>

          <Button
            type="submit"
            colorScheme="brand"
            isLoading={mutation.isPending}
            alignSelf={submitFullWidth ? "stretch" : "flex-start"}
          >
            {t("settings.changePassword")}
          </Button>
        </VStack>
      </form>
    </>
  );
}
