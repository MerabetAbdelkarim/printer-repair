import {
  Button,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  OrderedList,
  ListItem,
  useDisclosure,
} from "@chakra-ui/react";
import { FiDownload } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useInstallPrompt } from "./installPrompt";

// Shown only when the app can be installed and is not already running as an installed app
export function InstallAppButton() {
  const { t } = useTranslation();
  const { mode, install } = useInstallPrompt();
  const iosHelp = useDisclosure();

  if (!mode) return null;

  return (
    <>
      <Button
        variant="outline"
        colorScheme="brand"
        leftIcon={<FiDownload />}
        onClick={mode === "prompt" ? install : iosHelp.onOpen}
        w="calc(100% - 16px)"
        mx={2}
        h="40px"
        justifyContent="flex-start"
        mb={2}
      >
        {t("pwa.install")}
      </Button>

      <Modal isOpen={iosHelp.isOpen} onClose={iosHelp.onClose} isCentered size={{ base: "xs", sm: "md" }}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{t("pwa.iosTitle")}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <OrderedList spacing={2}>
              <ListItem>{t("pwa.iosStep1")}</ListItem>
              <ListItem>{t("pwa.iosStep2")}</ListItem>
              <ListItem>{t("pwa.iosStep3")}</ListItem>
            </OrderedList>
          </ModalBody>
          <ModalFooter>
            <Button colorScheme="brand" onClick={iosHelp.onClose}>
              {t("pwa.close")}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
}
