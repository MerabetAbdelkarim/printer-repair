import { Alert, AlertIcon } from "@chakra-ui/react";
import { ReactNode } from "react";

interface ErrorStateProps {
  message: ReactNode;
}

export function ErrorState({ message }: ErrorStateProps) {
  return (
    <Alert status="error" borderRadius="md">
      <AlertIcon />
      {message}
    </Alert>
  );
}
