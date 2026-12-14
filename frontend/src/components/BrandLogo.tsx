import { Image, useColorModeValue, type ImageProps } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";

/**
 * The PrintFix logo (navy text on light backgrounds, white text in dark mode).
 * "full" = name with the printer, which sits on the reading-start side: right in Arabic, left in English.
 * "mark" = the printer alone.
 */
export function BrandLogo({ variant = "full", ...rest }: { variant?: "full" | "mark" } & ImageProps) {
  const { i18n } = useTranslation();
  const base = variant === "mark" ? "/brand/mark" : `/brand/logo-${i18n.dir() === "rtl" ? "rtl" : "ltr"}`;
  const src = useColorModeValue(`${base}-light.png`, `${base}-dark.png`);
  return <Image src={src} alt="PrintFix - صيانة الطابعات" w="auto" draggable={false} {...rest} />;
}
