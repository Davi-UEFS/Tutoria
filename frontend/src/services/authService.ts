import { api } from './api';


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
        const response = await api.post<AuthResponse>('/api/auth/login', dados);
        return response.data;
    },
};
