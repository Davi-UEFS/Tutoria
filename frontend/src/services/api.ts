import axios from 'axios';

// Utiliza a variável de ambiente do Vite ou recai para o localhost por padrão
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const api = axios.create({
    baseURL: API_BASE_URL,
});