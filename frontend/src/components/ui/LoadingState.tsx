import { Center, Spinner } from "@chakra-ui/react";

export function LoadingState() {
  return (
    <Center h="50vh">
      <Spinner size="xl" />
    </Center>
  );
}
