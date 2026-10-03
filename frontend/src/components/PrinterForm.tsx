import {
  FormControl,
  FormLabel,
  Input,
  Textarea,
  FormErrorMessage,
  VStack,
  SimpleGrid,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";

interface PrinterFormProps {
  register: any;
  errors: Record<string, any>;
}

export function PrinterForm({ register, errors }: PrinterFormProps) {
  const { t } = useTranslation();

  return (
    <VStack spacing={4} align="stretch">
      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
        <FormControl isInvalid={!!errors.printer?.brand}>
          <FormLabel>{t("repairOrderForm.brandLabel")}</FormLabel>
          <Input
            {...register("printer.brand")}
            placeholder={t("repairOrderForm.brandPlaceholder")}
          />
          <FormErrorMessage>{errors.printer?.brand?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.printer?.model}>
          <FormLabel>{t("repairOrderForm.modelLabel")}</FormLabel>
          <Input
            {...register("printer.model")}
            placeholder={t("repairOrderForm.modelPlaceholder")}
          />
          <FormErrorMessage>{errors.printer?.model?.message}</FormErrorMessage>
        </FormControl>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
        <FormControl isInvalid={!!errors.printer?.serialNumber}>
          <FormLabel>{t("repairOrderForm.serialNumberLabel")}</FormLabel>
          <Input
            {...register("printer.serialNumber")}
            placeholder={t("repairOrderForm.serialNumberPlaceholder")}
          />
          <FormErrorMessage>{errors.printer?.serialNumber?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.printer?.printerType}>
          <FormLabel>{t("repairOrderForm.printerTypeLabel")}</FormLabel>
          <Input
            {...register("printer.printerType")}
            placeholder={t("repairOrderForm.printerTypePlaceholder")}
          />
          <FormErrorMessage>{errors.printer?.printerType?.message}</FormErrorMessage>
        </FormControl>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
        <FormControl isInvalid={!!errors.printer?.color}>
          <FormLabel>{t("repairOrderForm.colorLabel")}</FormLabel>
          <Input
            {...register("printer.color")}
            placeholder={t("repairOrderForm.colorPlaceholder")}
          />
          <FormErrorMessage>{errors.printer?.color?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.printer?.technicianNotes}>
          <FormLabel>{t("repairOrderForm.technicianNotesLabel")}</FormLabel>
          <Input
            {...register("printer.technicianNotes")}
            placeholder={t("repairOrderForm.technicianNotesPlaceholder")}
          />
          <FormErrorMessage>{errors.printer?.technicianNotes?.message}</FormErrorMessage>
        </FormControl>
      </SimpleGrid>

      <FormControl isInvalid={!!errors.printer?.customerProblem}>
        <FormLabel>{t("repairOrderForm.customerProblemLabel")}</FormLabel>
        <Textarea
          {...register("printer.customerProblem")}
          placeholder={t("repairOrderForm.customerProblemPlaceholder")}
          rows={3}
        />
        <FormErrorMessage>{errors.printer?.customerProblem?.message}</FormErrorMessage>
      </FormControl>
    </VStack>
  );
}
