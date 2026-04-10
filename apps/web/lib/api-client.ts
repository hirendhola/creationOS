import axios from "axios";

// Construct the base API URL (e.g. http://localhost:8080/api/v1)
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Crucial for Better Auth to pass session cookies
  headers: {
    "Content-Type": "application/json",
  },
});

// For routes that strictly require a Bearer token if not using cookies
apiClient.interceptors.request.use((config) => {
  // If we store an explicit access token (e.g. from a custom external integration), attach it
  const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Global error handler for responses
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // We can add global toast errors here later (e.g., if err.response.status === 402, show Quota Error)
    if (error.response?.status === 401) {
      // Trigger logout or refresh token logic
      if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);
