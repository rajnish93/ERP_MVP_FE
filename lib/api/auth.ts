import apiClient from "./client";
import Cookies from "js-cookie";

export interface LoginCredentials {
  username: string; // OAuth2 uses 'username' field for email
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface User {
  id: string;
  company_id: string;
  email: string;
  full_name: string;
  role: "admin" | "hr" | "employee";
  is_active: boolean;
  created_at: string;
}

// Helper function to extract workspace from current hostname
function getCurrentWorkspace(): string | null {
  if (typeof window === "undefined") return null;

  const hostname = window.location.hostname;
  const parts = hostname.split('.');

  // For lvh.me domains: subdomain.lvh.me -> subdomain
  if (hostname.endsWith('.lvh.me') && parts.length >= 3) {
    return parts[0];
  }

  // For localhost domains: subdomain.localhost -> subdomain
  if (hostname.endsWith('.localhost') && parts.length >= 2) {
    return parts[0];
  }

  return null;
}

export const authApi = {
  async login(credentials: LoginCredentials): Promise<TokenResponse> {
    const formData = new URLSearchParams();
    formData.append("username", credentials.username);
    formData.append("password", credentials.password);
    formData.append("grant_type", "password");

    const workspace = getCurrentWorkspace();
    const config = {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        ...(workspace ? { "X-Workspace": workspace } : {}),
      },
    };

    const response = await apiClient.post<TokenResponse>("/auth/token", formData, config);

    // Store token in cookie
    if (response.data.access_token) {
      Cookies.set("access_token", response.data.access_token, { expires: 7 }); // 7 days
    }

    return response.data;
  },

  async logout(): Promise<void> {
    Cookies.remove("access_token");
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  },

  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<User>("/users/me");
    return response.data;
  },

  async forgotPassword(email: string): Promise<{ message: string; reset_token?: string }> {
    const workspace = getCurrentWorkspace();
    const response = await apiClient.post("/auth/forgot-password", {
      email,
      workspace: workspace || ""
    });
    return response.data;
  },

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const response = await apiClient.post("/auth/reset-password", {
      token,
      new_password: newPassword,
    });
    return response.data;
  },

  isAuthenticated(): boolean {
    return !!Cookies.get("access_token");
  },
};

