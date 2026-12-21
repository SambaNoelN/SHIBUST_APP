import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import api from "../../services/api";

interface AuthUser {
  id: string;
  email: string;
  role: string;
  status: string;
  profilePhotoUrl?: string | null;
}

type LoginCredentials =
  | { accountType: "student"; matricule: string; phone: string }
  | { accountType: "lecturer"; email: string; phone: string }
  | { accountType: "super-admin"; email: string; password: string };

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateProfilePhoto: (profilePhotoUrl: string | null) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const accessToken = localStorage.getItem("shibust_access_token");
    if (!accessToken) {
      setIsLoading(false);
      return;
    }

    api
      .get<AuthUser>("/auth/me")
      .then((response) => setUser(response.data))
      .catch(() => {
        localStorage.removeItem("shibust_access_token");
        localStorage.removeItem("shibust_refresh_token");
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (credentials: LoginCredentials) => {
    const { accountType, ...loginFields } = credentials;
    const response = await api.post<{
      accessToken: string;
      refreshToken: string;
      user: AuthUser;
    }>(`/auth/login/${accountType}`, loginFields);

    localStorage.setItem("shibust_access_token", response.data.accessToken);
    localStorage.setItem("shibust_refresh_token", response.data.refreshToken);
    setUser(response.data.user);
    return response.data.user;
  };

  const updateProfilePhoto = async (profilePhotoUrl: string | null) => {
    const response = await api.patch<{ profilePhotoUrl: string | null }>(
      "/auth/me/profile-photo",
      { profilePhotoUrl },
    );
    setUser((currentUser) =>
      currentUser
        ? { ...currentUser, profilePhotoUrl: response.data.profilePhotoUrl }
        : currentUser,
    );
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout", {
        refreshToken: localStorage.getItem("shibust_refresh_token"),
      });
    } finally {
      localStorage.removeItem("shibust_access_token");
      localStorage.removeItem("shibust_refresh_token");
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, logout, updateProfilePhoto }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
