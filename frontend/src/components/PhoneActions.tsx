import { HStack, IconButton, Link, Text } from "@chakra-ui/react";
import { FiPhone } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { useTranslation } from "react-i18next";

/** Local Algerian numbers (0XXXXXXXXX) become 213XXXXXXXXX for WhatsApp; other formats keep their digits. */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return `213${digits.slice(1)}`;
  return digits;
}

/** The phone number as a call link, with call and WhatsApp buttons big enough for a finger. */
export function PhoneActions({ phone }: { phone: string | null | undefined }) {
  const { t } = useTranslation();
  if (!phone) return <Text>-</Text>;

  return (
    <HStack spacing={2} onClick={(e) => e.stopPropagation()}>
      <Link href={`tel:${phone.replace(/\s/g, "")}`} fontWeight="medium" dir="ltr" color="brand.500" display="inline-flex" alignItems="center" minH="40px">
        {phone}
      </Link>
      <IconButton
        as="a"
        href={`tel:${phone.replace(/\s/g, "")}`}
        aria-label={t("phone.call")}
        title={t("phone.call")}
        icon={<FiPhone />}
        size="md"
        variant="outline"
        colorScheme="brand"
      />
      <IconButton
        as="a"
        href={`https://wa.me/${whatsappNumber(phone)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("phone.whatsapp")}
        title={t("phone.whatsapp")}
        icon={<FaWhatsapp />}
        size="md"
        variant="outline"
        colorScheme="green"
      />
    </HStack>
  );
}
