import { api } from '../../../shared/services/api';


export interface LoginRequest {
    email: string;
    senha: string;
}

export interface RecuperacaoSenhaRequest {
    email: string;
}

export interface NovaSenhaRequest {
    email: string;
    codigo: number;
    novaSenha: string;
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
    solicitarRecuperacao: async (dados: RecuperacaoSenhaRequest): Promise<void> => {
        await api.post('/api/recuperacao-senha', dados);
    },
    redefinirSenha: async (
        dados: NovaSenhaRequest
    ): Promise<void> => {
        await api.post("/api/recuperacao-senha/redefinir", dados);
    },

};
