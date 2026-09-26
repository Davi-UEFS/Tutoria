import axios from 'axios';

// Utiliza a variável de ambiente do Vite ou recai para o localhost por padrão
export const API_BASE_URL = 'https://tutoria-xmp2.onrender.com';

export const api = axios.create({
    baseURL: API_BASE_URL,
});