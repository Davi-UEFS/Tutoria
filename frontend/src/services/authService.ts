import axios from 'axios';

// URL base da API Spring Boot
const API_URL = 'http://localhost:8080/auth';

export interface LoginRequest {
    email: string;
    senha: string;
}

export interface AuthResponse {
    token: string;
    nome: string;
    tipo: string;
    fotoPerfilUrl?: string;
}

export const authService = {
    login: async (dados: LoginRequest): Promise<AuthResponse> => {
        const response = await axios.post<AuthResponse>(`${API_URL}/login`, dados);
        return response.data;
    },
};