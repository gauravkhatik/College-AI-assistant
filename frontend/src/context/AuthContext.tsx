import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { AuthResponse, User } from "../types";

interface AuthValue {
  user: User | null;
  token: string | null;
  signIn: (auth: AuthResponse) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthValue | undefined>(undefined);

function storedUser(): User | null {
  try {
    const value = localStorage.getItem("college_assistant_user");
    return value ? (JSON.parse(value) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(storedUser);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("college_assistant_token"));

  const value = useMemo<AuthValue>(() => ({
    user,
    token,
    signIn: (auth) => {
      localStorage.setItem("college_assistant_token", auth.access_token);
      localStorage.setItem("college_assistant_user", JSON.stringify(auth.user));
      setToken(auth.access_token);
      setUser(auth.user);
    },
    signOut: () => {
      localStorage.removeItem("college_assistant_token");
      localStorage.removeItem("college_assistant_user");
      setToken(null);
      setUser(null);
    }
  }), [user, token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
