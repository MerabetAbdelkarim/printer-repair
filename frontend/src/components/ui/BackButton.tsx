import { Button } from "@chakra-ui/react";
import { FiArrowLeft } from "react-icons/fi";
import { useNavigate } from "react-router-dom";

interface BackButtonProps {
  to?: string;
  label?: string;
  onClick?: () => void;
}

export function BackButton({ to, label, onClick }: BackButtonProps) {
  const navigate = useNavigate();

  return (
    <Button
      leftIcon={<FiArrowLeft />}
      variant="ghost"
      mb={6}
      onClick={onClick || (() => (to ? navigate(to) : navigate(-1)))}
    >
      {label || "Back"}
    </Button>
  );
}
