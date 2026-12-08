import axios from "axios";
import { getToken, removeToken } from "../utils";
import { reportApiFailure } from "../connection/connectionStatus";
import { createOfflineAdapter } from "../offline/offlineAdapter";
import { clearSnapshot } from "../offline/snapshotStore";

const api = axios.create({
  baseURL: "/api",
  // Reads fall back to the on-device copy when the server cannot be reached (see offline/)
  adapter: createOfflineAdapter(axios.getAdapter(axios.defaults.adapter)),
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // No answer at all, or the proxy could not reach the API: let the connection banner find out why
    const status = error.response?.status;
    if (!error.response || status === 502 || status === 503 || status === 504) {
      reportApiFailure();
    }
    // A wrong password is an ordinary 401: let the login page show it instead of reloading
    const isLoginRequest = error.config?.url?.includes("/auth/login");
    if (error.response?.status === 401 && !isLoginRequest) {
      // Session expired, or the account was disabled or deleted
      removeToken();
      localStorage.removeItem("auth_user");
      clearSnapshot();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login?session=expired";
      }
    }
    if (error.response?.status === 403 && error.response?.data?.data?.code === "PASSWORD_CHANGE_REQUIRED") {
      try {
        const user = JSON.parse(localStorage.getItem("auth_user") || "null");
        if (user) localStorage.setItem("auth_user", JSON.stringify({ ...user, mustChangePassword: true }));
      } catch {
        // ignore malformed stored user; the change-password page only needs the token
      }
      if (window.location.pathname !== "/change-password") {
        window.location.href = "/change-password";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
