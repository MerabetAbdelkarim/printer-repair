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
  Textarea,
  FormErrorMessage,
  VStack,
  Alert,
  AlertIcon,
  Checkbox,
  HStack,
} from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { customerService } from "../services";
import { Customer } from "../types";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const createCustomerSchema = z.object({
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must not exceed 100 characters"),
  phone: z
    .string()
    .min(1, "Phone is required"),
  secondaryPhone: z
    .string()
    .optional()
    .or(z.literal("")),
  city: z
    .string()
    .optional()
    .or(z.literal("")),
  address: z
    .string()
    .optional()
    .or(z.literal("")),
  notes: z
    .string()
    .optional()
    .or(z.literal("")),
  isInstitution: z.boolean().optional(),
  taxId: z.string().optional().or(z.literal("")),
});

const updateCustomerSchema = z.object({
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must not exceed 100 characters")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .min(1, "Phone is required")
    .optional(),
  secondaryPhone: z
    .string()
    .optional()
    .or(z.literal("")),
  city: z
    .string()
    .optional()
    .or(z.literal("")),
  address: z
    .string()
    .optional()
    .or(z.literal("")),
  notes: z
    .string()
    .optional()
    .or(z.literal("")),
  isInstitution: z.boolean().optional(),
  taxId: z.string().optional().or(z.literal("")),
});

type CreateCustomerForm = z.infer<typeof createCustomerSchema>;
type UpdateCustomerForm = z.infer<typeof updateCustomerSchema>;

interface CustomerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
  isEditing: boolean;
  onSuccess: () => void;
}

export function CustomerFormModal({ isOpen, onClose, customer, isEditing, onSuccess }: CustomerFormModalProps) {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);

  const schema = isEditing ? updateCustomerSchema : createCustomerSchema;
  type FormData = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      phone: "",
      secondaryPhone: "",
      city: "",
      address: "",
      notes: "",
      isInstitution: false,
      taxId: "",
    },
  });
  const isInstitution = watch("isInstitution" as any);

  useEffect(() => {
    if (customer) {
      reset({
        fullName: customer.fullName,
        phone: customer.phone,
        secondaryPhone: customer.secondaryPhone ?? "",
        city: customer.city ?? "",
        address: customer.address ?? "",
        notes: customer.notes ?? "",
        isInstitution: (customer as any).isInstitution ?? false,
        taxId: (customer as any).taxId ?? "",
      } as any);
    } else {
      reset({
        fullName: "",
        phone: "",
        secondaryPhone: "",
        city: "",
        address: "",
        notes: "",
        isInstitution: false,
        taxId: "",
      } as any);
    }
  }, [customer, reset, isOpen]);

  const getErrorMessage = (err: unknown): string => {
    if (axios.isAxiosError(err) && err.response) {
      if (err.response.status === 409) {
        return t("customerForm.duplicatePhone");
      }
      if (err.response.data && typeof err.response.data === "object" && "message" in err.response.data) {
        return (err.response.data as { message: string }).message;
      }
    }
    return t("customerForm.generalError");
  };

  const createMutation = useMutation({
    mutationFn: (data: CreateCustomerForm) =>
      customerService.create(data),
    onSuccess,
    onError: (err: Error) => {
      setError(getErrorMessage(err));
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: UpdateCustomerForm) => {
      const cleanedData: Record<string, unknown> = {};
      if (data.fullName) cleanedData.fullName = data.fullName;
      if (data.phone) cleanedData.phone = data.phone;
      if (data.secondaryPhone !== undefined) cleanedData.secondaryPhone = data.secondaryPhone || null;
      if (data.city !== undefined) cleanedData.city = data.city || null;
      if (data.address !== undefined) cleanedData.address = data.address || null;
      if (data.notes !== undefined) cleanedData.notes = data.notes || null;
      if ((data as any).isInstitution !== undefined) cleanedData.isInstitution = (data as any).isInstitution;
      if ((data as any).taxId !== undefined) cleanedData.taxId = (data as any).taxId || null;
      return customerService.update(customer!.id, cleanedData);
    },
    onSuccess,
    onError: (err: Error) => {
      setError(getErrorMessage(err));
    },
  });

  const onSubmit = (data: FormData) => {
    setError(null);
    if (isEditing) {
      updateMutation.mutate(data as UpdateCustomerForm);
    } else {
      createMutation.mutate(data as CreateCustomerForm);
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          {isEditing ? t("customerForm.editTitle") : t("customerForm.addTitle")}
        </ModalHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <ModalBody>
            <VStack spacing={4}>
              {error && (
                <Alert status="error" borderRadius="md" fontSize="sm">
                  <AlertIcon />
                  {error}
                </Alert>
              )}

              <FormControl isInvalid={!!(errors as Record<string, unknown>).fullName}>
                <FormLabel>{t("customerForm.fullNameLabel")}</FormLabel>
                <Input {...register("fullName")} placeholder={t("customerForm.fullNamePlaceholder")} />
                <FormErrorMessage>{(errors as Record<string, { message?: string }>).fullName?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!(errors as Record<string, unknown>).phone}>
                <FormLabel>{t("customerForm.phoneLabel")}</FormLabel>
                <Input {...register("phone")} placeholder={t("customerForm.phonePlaceholder")} />
                <FormErrorMessage>{(errors as Record<string, { message?: string }>).phone?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!(errors as Record<string, unknown>).secondaryPhone}>
                <FormLabel>{t("customerForm.secondaryPhoneLabel")}</FormLabel>
                <Input {...register("secondaryPhone")} placeholder={t("customerForm.secondaryPhonePlaceholder")} />
                <FormErrorMessage>{(errors as Record<string, { message?: string }>).secondaryPhone?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!(errors as Record<string, unknown>).city}>
                <FormLabel>{t("customerForm.cityLabel")}</FormLabel>
                <Input {...register("city")} placeholder={t("customerForm.cityPlaceholder")} />
                <FormErrorMessage>{(errors as Record<string, { message?: string }>).city?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!(errors as Record<string, unknown>).address}>
                <FormLabel>{t("customerForm.addressLabel")}</FormLabel>
                <Input {...register("address")} placeholder={t("customerForm.addressPlaceholder")} />
                <FormErrorMessage>{(errors as Record<string, { message?: string }>).address?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!(errors as Record<string, unknown>).notes}>
                <FormLabel>{t("customerForm.notesLabel")}</FormLabel>
                <Textarea {...register("notes")} placeholder={t("customerForm.notesPlaceholder")} />
                <FormErrorMessage>{(errors as Record<string, { message?: string }>).notes?.message}</FormErrorMessage>
              </FormControl>

              <HStack spacing={4} align="flex-start">
                <FormControl>
                  <Checkbox {...register("isInstitution")}>{t("customerForm.isInstitution")}</Checkbox>
                </FormControl>
                {isInstitution && (
                  <FormControl>
                    <FormLabel>{t("customerForm.taxIdLabel")}</FormLabel>
                    <Input {...register("taxId")} placeholder={t("customerForm.taxIdPlaceholder")} />
                  </FormControl>
                )}
              </HStack>
            </VStack>
          </ModalBody>

          <ModalFooter>
            <Button variant="ghost" marginEnd={3} onClick={onClose}>
              {t("customerForm.cancel")}
            </Button>
            <Button colorScheme="brand" type="submit" isLoading={isLoading}>
              {isEditing ? t("customerForm.save") : t("customerForm.create")}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
