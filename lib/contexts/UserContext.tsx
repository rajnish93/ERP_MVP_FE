"use client";

import { createContext, useContext, useEffect, useState, useRef, ReactNode, useCallback } from "react";
import { authApi, User } from "@/lib/api/auth";
import Cookies from "js-cookie";

interface UserContextType {
  user: User | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const isFetchingRef = useRef(false);
  const lastTokenRef = useRef<string | undefined>(undefined);

  const fetchUser = useCallback(async () => {
    // Prevent concurrent fetches
    if (isFetchingRef.current) return;

    isFetchingRef.current = true;

    const currentToken = Cookies.get("access_token");

    if (!currentToken) {
      setUser(null);
      setLoading(false);
      isFetchingRef.current = false;
      lastTokenRef.current = undefined;
      return;
    }

    // If token hasn't changed, don't refetch
    if (currentToken === lastTokenRef.current) {
      isFetchingRef.current = false;
      return;
    }

    try {
      const userData = await authApi.getCurrentUser();
      setUser(userData);
      lastTokenRef.current = currentToken;
    } catch (error) {
      console.error("Error fetching user:", error);
      setUser(null);
      lastTokenRef.current = undefined;
      // Don't redirect here - let individual pages handle auth
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);

  const refreshUser = useCallback(async () => {
    // Reset the last token to force a refetch
    lastTokenRef.current = undefined;
    await fetchUser();
  }, [fetchUser]);

  return (
    <UserContext.Provider value={{ user, loading, refreshUser }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}

