import type { TFunction } from "i18next";
import i18n from "../i18n";
import { OFFLINE_WRITE_BLOCKED } from "../offline/offlineAdapter";

// The API answers in English; known messages are shown in the interface language instead.
// Unknown messages are shown as they are, so a new server message is never hidden.
const KNOWN_MESSAGES: Record<string, string> = {
  "A printer with this serial number already exists": "apiErrors.serialExists",
  "A record with the same unique value already exists": "apiErrors.duplicateValue",
  "Account is disabled": "login.accountDisabled",
  "Account is disabled or no longer exists": "login.sessionExpired",
  "At least one item is required": "apiErrors.itemRequired",
  "Cannot delete an admin user": "apiErrors.cannotDeleteAdmin",
  "Current password is incorrect": "apiErrors.wrongCurrentPassword",
  "Customer not found": "apiErrors.customerNotFound",
  "Endpoint not found": "apiErrors.generic",
  "Invalid id": "apiErrors.generic",
  "Invoice not found": "apiErrors.invoiceNotFound",
  "Only draft invoices can be deleted. Cancel the invoice instead.": "invoices.deleteOnlyDraft",
  "Only draft invoices can have their items, tax or discount changed.": "apiErrors.invoiceAmountsLocked",
  "Phone number already exists": "apiErrors.phoneExists",
  "Printer not found": "apiErrors.printerNotFound",
  "This printer belongs to another customer": "apiErrors.printerOtherCustomer",
  "Repair order not found": "apiErrors.orderNotFound",
  "The new password must be different from the current one": "apiErrors.samePassword",
  "This customer has repair orders or invoices and cannot be deleted.": "customers.keepHistory",
  "This printer has repair orders and cannot be deleted.": "apiErrors.printerHasOrders",
  "This record is linked to other records and cannot be deleted": "apiErrors.linkedRecord",
  "This user has work history and cannot be deleted. Disable the account instead.": "workers.disableInstead",
  "Too many failed attempts. Please wait 15 minutes and try again.": "login.tooManyAttempts",
  "User not found": "apiErrors.userNotFound",
  "Username already exists": "apiErrors.usernameExists",
  "You cannot disable your own account": "apiErrors.cannotDisableSelf",
  "You do not have permission to perform this action": "apiErrors.forbidden",
  "You must change your password before continuing": "forcePassword.explanation",
};

// "Invalid status transition: RECEIVED -> REPAIRING" (repair orders and invoices)
const TRANSITION = /^Invalid status transition: (\w+) -> (\w+)$/;

function statusLabel(t: TFunction, status: string): string {
  for (const key of [`repairOrders.status.${status}`, `invoices.status.${status}`]) {
    if (i18n.exists(key)) return t(key);
  }
  return status;
}

export function apiErrorMessage(err: unknown, t: TFunction): string | undefined {
  if ((err as { code?: string })?.code === OFFLINE_WRITE_BLOCKED) return t("offline.writeBlocked");
  const response = (err as { response?: { status?: number; data?: { message?: string } } })?.response;
  if (!response) return err ? t("apiErrors.network") : undefined;
  if (response.status === 429) return t("login.tooManyAttempts");

  const message = response.data?.message;
  if (!message) return undefined;

  const key = KNOWN_MESSAGES[message];
  if (key) return t(key);

  const [, from, to] = message.match(TRANSITION) ?? [];
  if (from && to) {
    return t("apiErrors.invalidTransition", { from: statusLabel(t, from), to: statusLabel(t, to) });
  }
  return message;
}
