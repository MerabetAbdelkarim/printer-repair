import { createContext, useState, useCallback, type ReactNode } from "react";
import { Role } from "../types";
import { authService } from "../services";
import { LoginInput } from "../types";
import { setToken, removeToken, isAuthenticated } from "../utils";

interface AuthState {
  user: {
    id: number;
    fullName: string;
    username: string;
    role: Role;
    isActive: boolean;
    mustChangePassword?: boolean;
  } | null;
  isAuthenticated: boolean;
}

interface AuthContextType extends AuthState {
  login: (input: LoginInput) => Promise<void>;
  logout: () => void;
  markPasswordChanged: () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() => {
    const storedUser = localStorage.getItem("auth_user");
    const user = storedUser ? JSON.parse(storedUser) : null;
    return {
      user,
      isAuthenticated: isAuthenticated() && !!user,
    };
  });

  const login = useCallback(async (input: LoginInput) => {
    const response = await authService.login(input);
    setToken(response.token);
    localStorage.setItem("auth_user", JSON.stringify(response.user));
    setState({
      user: response.user as AuthState["user"],
      isAuthenticated: true,
    });
  }, []);

  const logout = useCallback(() => {
    removeToken();
    localStorage.removeItem("auth_user");
    setState({
      user: null,
      isAuthenticated: false,
    });
  }, []);

  const markPasswordChanged = useCallback(() => {
    setState((prev) => {
      if (!prev.user) return prev;
      const user = { ...prev.user, mustChangePassword: false };
      localStorage.setItem("auth_user", JSON.stringify(user));
      return { ...prev, user };
    });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, logout, markPasswordChanged }}>
      {children}
    </AuthContext.Provider>
  );
}
