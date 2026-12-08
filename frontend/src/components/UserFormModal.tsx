import { useEffect } from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  FormControl,
  FormLabel,
  Input,
  FormErrorMessage,
  Select,
  VStack,
  Alert,
  AlertIcon,
} from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { userService } from "../services";
import { User, Role } from "../types";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { apiErrorMessage } from "../utils/apiError";

const createSchemas = (tr: (key: string) => string) => {
  const createUserSchema = z.object({
    fullName: z.string().min(2, tr("validation.fullNameMin")).max(100),
    username: z
      .string()
      .min(3, tr("validation.usernameMin"))
      .max(50)
      .regex(/^[a-zA-Z0-9_]+$/, tr("validation.usernameRegex")),
    password: z.string().min(6, tr("validation.passwordMin")).max(100),
    role: z.enum([Role.ADMIN, Role.WORKER]),
  });

  const updateUserSchema = z.object({
    fullName: z.string().min(2, tr("validation.fullNameMin")).max(100).optional().or(z.literal("")),
    username: z
      .string()
      .min(3, tr("validation.usernameMin"))
      .max(50)
      .regex(/^[a-zA-Z0-9_]+$/, tr("validation.usernameRegex"))
      .optional()
      .or(z.literal("")),
    password: z.string().min(6, tr("validation.passwordMin")).max(100).optional().or(z.literal("")),
    role: z.enum([Role.ADMIN, Role.WORKER]).optional(),
    isActive: z.boolean().optional(),
  });

  return { createUserSchema, updateUserSchema };
};

type CreateUserForm = z.infer<ReturnType<typeof createSchemas>["createUserSchema"]>;
type UpdateUserForm = z.infer<ReturnType<typeof createSchemas>["updateUserSchema"]>;

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isEditing: boolean;
  onSuccess: () => void;
}

export function UserFormModal({ isOpen, onClose, user, isEditing, onSuccess }: UserFormModalProps) {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);

  const { createUserSchema, updateUserSchema } = createSchemas(t);
  const createSchema = isEditing ? updateUserSchema : createUserSchema;
  type FormData = z.infer<typeof createSchema>;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      fullName: "",
      username: "",
      password: "",
      role: Role.WORKER,
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        fullName: user.fullName,
        username: user.username,
        password: "",
        role: user.role,
      });
    } else {
      reset({
        fullName: "",
        username: "",
        password: "",
        role: Role.WORKER,
      });
    }
  }, [user, reset, isOpen]);

  const createMutation = useMutation({
    mutationFn: (data: CreateUserForm) =>
      userService.create(data as { fullName: string; username: string; password: string; role: Role }),
    onSuccess,
    onError: (err: Error) => {
      setError(apiErrorMessage(err, t) ?? err.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: UpdateUserForm) => {
      const cleanedData: Record<string, unknown> = {};
      if (data.fullName) cleanedData.fullName = data.fullName;
      if (data.username) cleanedData.username = data.username;
      if (data.password) cleanedData.password = data.password;
      if (data.role) cleanedData.role = data.role;
      return userService.update(user!.id, cleanedData);
    },
    onSuccess,
    onError: (err: Error) => {
      setError(apiErrorMessage(err, t) ?? err.message);
    },
  });

  const onSubmit = (data: FormData) => {
    setError(null);
    if (isEditing) {
      updateMutation.mutate(data as UpdateUserForm);
    } else {
      createMutation.mutate(data as CreateUserForm);
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{isEditing ? t("userForm.editTitle") : t("userForm.addTitle")}</ModalHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <ModalBody>
            <VStack spacing={4}>
              {error && (
                <Alert status="error" borderRadius="md" fontSize="sm">
                  <AlertIcon />
                  {error}
                </Alert>
              )}

              <FormControl isInvalid={!!((errors as Record<string, unknown>).fullName)}>
                <FormLabel>{t("userForm.fullNameLabel")}</FormLabel>
                <Input {...register("fullName")} placeholder={t("userForm.fullNameLabel")} />
                <FormErrorMessage>{(errors as Record<string, { message?: string }>).fullName?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!((errors as Record<string, unknown>).username)}>
                <FormLabel>{t("userForm.usernameLabel")}</FormLabel>
                <Input {...register("username")} placeholder={t("userForm.usernameLabel")} />
                <FormErrorMessage>{(errors as Record<string, { message?: string }>).username?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!((errors as Record<string, unknown>).password)}>
                <FormLabel>{isEditing ? t("userForm.newPasswordLabel") : t("userForm.passwordLabel")}</FormLabel>
                <Input {...register("password")} type="password" placeholder={isEditing ? t("userForm.passwordPlaceholderEdit") : t("userForm.passwordPlaceholder")} />
                <FormErrorMessage>{(errors as Record<string, { message?: string }>).password?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!((errors as Record<string, unknown>).role)}>
                <FormLabel>{t("userForm.roleLabel")}</FormLabel>
                <Select {...register("role")}>
                  <option value={Role.WORKER}>{t("userForm.optionWorker")}</option>
                  <option value={Role.ADMIN}>{t("userForm.optionAdmin")}</option>
                </Select>
                <FormErrorMessage>{(errors as Record<string, { message?: string }>).role?.message}</FormErrorMessage>
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter>
            <Button variant="ghost" marginEnd={3} onClick={onClose}>
              {t("userForm.cancel")}
            </Button>
            <Button colorScheme="brand" type="submit" isLoading={isLoading}>
              {isEditing ? t("userForm.save") : t("userForm.create")}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
