import axios from "axios";
import { clearAuthSession } from "../../shared/utils/authUtils";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("@token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url;

    // Endpoints que NÃO devem redirecionar para login
    const isPublicOrAuthRequest =
      requestUrl?.includes("/auth/login") ||
      requestUrl?.includes("/usuarios/alunos") || //Cadastro
      requestUrl?.includes("/recuperacao-senha");

    if (status === 401 && !isPublicOrAuthRequest) {
      clearAuthSession();

      if (window.location.pathname !== "/login") {
        window.location.replace("/login");
      }
    }

    return Promise.reject(error);
  }
);