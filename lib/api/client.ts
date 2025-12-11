import axios, { AxiosInstance, AxiosError } from "axios";
import Cookies from "js-cookie";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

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

// Request interceptor to add auth token and workspace
apiClient.interceptors.request.use(
  (config) => {
    const token = Cookies.get("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Add workspace header for multi-tenant requests
    const workspace = getCurrentWorkspace();
    if (workspace) {
      config.headers["X-Workspace"] = workspace;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token
      Cookies.remove("access_token");

      // Dispatch custom event for app to handle
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth:unauthorized"));
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;

