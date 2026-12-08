import { createContext, useState, useCallback, type ReactNode } from "react";
import { Role } from "../types";
import { authService } from "../services";
import { LoginInput } from "../types";
import { setToken, removeToken, isAuthenticated } from "../utils";
import { clearSnapshot, refreshSnapshot } from "../offline/snapshotStore";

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
    // Keep a copy on the device for working while offline
    void refreshSnapshot();
  }, []);

  const logout = useCallback(() => {
    removeToken();
    localStorage.removeItem("auth_user");
    // Customer data must not stay on the device after logout
    clearSnapshot();
    setState({
      user: null,
      isAuthenticated: false,
    });
  }, []);

  const markPasswordChanged = useCallback(() => {
    // Update storage first (not inside the state updater, which React may run later or twice)
    const stored = localStorage.getItem("auth_user");
    if (stored) {
      localStorage.setItem("auth_user", JSON.stringify({ ...JSON.parse(stored), mustChangePassword: false }));
    }
    setState((prev) => (prev.user ? { ...prev, user: { ...prev.user, mustChangePassword: false } } : prev));
    // The snapshot is refused until the password is changed: fetch it now
    void refreshSnapshot();
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, logout, markPasswordChanged }}>
      {children}
    </AuthContext.Provider>
  );
}
