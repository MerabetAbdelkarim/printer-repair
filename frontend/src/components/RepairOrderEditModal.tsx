import { useEffect, useState } from "react";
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
  Textarea,
  FormErrorMessage,
  VStack,
  Alert,
  AlertIcon,
  SimpleGrid,
  Spinner,
  Center,
  Box,
  Text,
  Switch,
  Flex,
  useColorMode,
} from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { repairOrderService } from "../services";
import { RepairOrder } from "../types";
import { useTranslation } from "react-i18next";
import { apiErrorMessage } from "../utils/apiError";

const editSchema = z.object({
  customerProblem: z.string().optional().or(z.literal("")),
  technicianNotes: z.string().optional().or(z.literal("")),
  diagnosis: z.string().optional().or(z.literal("")),
  partsReplaced: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
  cartridgeReceived: z.boolean(),
});

type EditForm = z.infer<typeof editSchema>;

interface RepairOrderEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number | null;
  onSuccess: () => void;
}

export function RepairOrderEditModal({ isOpen, onClose, orderId, onSuccess }: RepairOrderEditModalProps) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  const [error, setError] = useState<string | null>(null);

  const { data: order, isLoading } = useQuery<RepairOrder>({
    queryKey: ["repair-order", orderId],
    queryFn: () => repairOrderService.findById(orderId!),
    enabled: !!orderId && isOpen,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditForm>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      customerProblem: "",
      technicianNotes: "",
      diagnosis: "",
      partsReplaced: "",
      notes: "",
      cartridgeReceived: false,
    },
  });

  useEffect(() => {
    if (order) {
      reset({
        customerProblem: order.customerProblem || "",
        technicianNotes: order.technicianNotes || "",
        diagnosis: order.diagnosis || "",
        partsReplaced: order.partsReplaced || "",
        notes: order.notes || "",
        cartridgeReceived: order.cartridgeReceived ?? false,
      });
    }
  }, [order, reset]);

  const updateMutation = useMutation({
    mutationFn: (data: EditForm) =>
      repairOrderService.update(orderId!, {
        customerProblem: data.customerProblem || undefined,
        technicianNotes: data.technicianNotes || undefined,
        diagnosis: data.diagnosis || undefined,
        partsReplaced: data.partsReplaced || undefined,
        notes: data.notes || undefined,
        cartridgeReceived: data.cartridgeReceived,
      }),
    onSuccess: () => {
      onSuccess();
      onClose();
    },
    onError: (err: Error) => {
      setError(apiErrorMessage(err, t) ?? err.message);
    },
  });

  const onSubmit = (data: EditForm) => {
    setError(null);
    updateMutation.mutate(data);
  };

  const bgColor = colorMode === "dark" ? "gray.700" : "gray.50";
  const borderColor = colorMode === "dark" ? "gray.600" : "gray.200";

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          <Text fontSize="lg">{t("repairOrders.edit")}</Text>
          {order && (
            <Text fontSize="sm" fontWeight="normal" color="gray.500" mt={1}>
              {order.orderNumber} — {order.customer.fullName}
            </Text>
          )}
        </ModalHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <ModalBody>
            {isLoading ? (
              <Center py={8}>
                <Spinner />
              </Center>
            ) : (
              <VStack spacing={4} align="stretch">
                {error && (
                  <Alert status="error" borderRadius="md" fontSize="sm">
                    <AlertIcon />
                    {error}
                  </Alert>
                )}

                <Box p={4} borderRadius="lg" bg={bgColor} borderWidth="1px" borderColor={borderColor}>
                  <Text fontSize="sm" fontWeight="bold" mb={3}>
                    {t("repairOrderForm.repairDetails")}
                  </Text>

                  <SimpleGrid columns={2} spacing={3}>
                    <FormControl isInvalid={!!errors.diagnosis} size="sm" gridColumn="span 2">
                      <FormLabel fontSize="xs">{t("repairOrderForm.diagnosisLabel")}</FormLabel>
                      <Textarea {...register("diagnosis")} placeholder={t("repairOrderForm.diagnosisPlaceholder")} rows={2} size="sm" />
                      <FormErrorMessage fontSize="xs">{errors.diagnosis?.message}</FormErrorMessage>
                    </FormControl>

                    <FormControl isInvalid={!!errors.partsReplaced} size="sm" gridColumn="span 2">
                      <FormLabel fontSize="xs">{t("repairOrderForm.partsReplacedLabel")}</FormLabel>
                      <Textarea {...register("partsReplaced")} placeholder={t("repairOrderForm.partsReplacedPlaceholder")} rows={2} size="sm" />
                      <FormErrorMessage fontSize="xs">{errors.partsReplaced?.message}</FormErrorMessage>
                    </FormControl>

                    <FormControl isInvalid={!!errors.customerProblem} size="sm" gridColumn="span 2">
                      <FormLabel fontSize="xs">{t("repairOrderForm.customerProblemLabel")}</FormLabel>
                      <Textarea {...register("customerProblem")} placeholder={t("repairOrderForm.customerProblemPlaceholder")} rows={2} size="sm" />
                      <FormErrorMessage fontSize="xs">{errors.customerProblem?.message}</FormErrorMessage>
                    </FormControl>

                    <FormControl isInvalid={!!errors.technicianNotes} size="sm" gridColumn="span 2">
                      <FormLabel fontSize="xs">{t("repairOrderForm.technicianNotesLabel")}</FormLabel>
                      <Textarea {...register("technicianNotes")} placeholder={t("repairOrderForm.technicianNotesPlaceholder")} rows={2} size="sm" />
                      <FormErrorMessage fontSize="xs">{errors.technicianNotes?.message}</FormErrorMessage>
                    </FormControl>
                  </SimpleGrid>
                </Box>

                <Flex as="label" align="center" justify="space-between" p={4} borderRadius="lg" bg={bgColor} borderWidth="1px" borderColor={borderColor} cursor="pointer">
                  <Text fontSize="sm" fontWeight="bold">{t("intake.cartridge")}</Text>
                  <Switch colorScheme="brand" {...register("cartridgeReceived")} />
                </Flex>

                <Box p={4} borderRadius="lg" bg={bgColor} borderWidth="1px" borderColor={borderColor}>
                  <Text fontSize="sm" fontWeight="bold" mb={3}>
                    {t("repairOrderForm.notesLabel")}
                  </Text>
                  <FormControl isInvalid={!!errors.notes} size="sm">
                    <Textarea {...register("notes")} placeholder={t("repairOrderForm.notesPlaceholder")} rows={3} size="sm" />
                    <FormErrorMessage fontSize="xs">{errors.notes?.message}</FormErrorMessage>
                  </FormControl>
                </Box>
              </VStack>
            )}
          </ModalBody>

          <ModalFooter>
            <Button variant="ghost" size="sm" marginEnd={3} onClick={onClose}>
              {t("repairOrders.cancel")}
            </Button>
            <Button colorScheme="brand" size="sm" type="submit" isLoading={updateMutation.isPending}>
              {t("repairOrders.save")}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
