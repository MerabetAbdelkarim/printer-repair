import { Input, InputGroup, InputLeftElement } from "@chakra-ui/react";
import { FiSearch } from "react-icons/fi";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  maxW?: string;
}

export function SearchInput({ value, onChange, placeholder, maxW = "300px" }: SearchInputProps) {
  return (
    <InputGroup maxW={maxW}>
      <InputLeftElement>
        <FiSearch />
      </InputLeftElement>
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        size="sm"
      />
    </InputGroup>
  );
}
