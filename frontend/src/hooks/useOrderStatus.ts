import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { repairOrderService } from "../services";
import { apiErrorMessage } from "../utils/apiError";

/** Changes one order's status from anywhere (table, side panel, order page) and refreshes every view that shows it. */
export function useOrderStatus() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => repairOrderService.update(id, { status }),
    onSuccess: () => {
      toast({ title: t("repairOrders.toast.statusUpdated"), status: "success", duration: 2000 });
      // Lists, board, counters, order page, printer history and dashboard all show the status
      void queryClient.invalidateQueries();
    },
    onError: (err) => {
      toast({
        title: t("repairOrders.toast.updateFailed"),
        description: apiErrorMessage(err, t),
        status: "error",
        duration: 4000,
      });
    },
  });
}
