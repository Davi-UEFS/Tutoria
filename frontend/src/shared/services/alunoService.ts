import { api } from './api';

export interface AlunoCadastroRequest {
  nome: string;
  email: string;
  senha?: string;
  matricula?: string;
  fotoPerfil: File | null;
}

export interface AlunoAtualizacaoRequest {
  nome: string;
  matricula: string;
  email: string;
  fotoPerfil?: File | null;
}

export interface PerfilUsuario {
  id: string;
  nome: string;
  email: string;
  matricula: string;
  fotoPerfilUrl: string | null;
  ativo: boolean;
}

export const alunoService = {
  cadastrar: async (dados: AlunoCadastroRequest) => {
    const formData = new FormData();
    formData.append('nome', dados.nome);
    formData.append('email', dados.email);
    if (dados.senha) formData.append('senha', dados.senha);
    if (dados.matricula) formData.append('matricula', dados.matricula);
    if (dados.fotoPerfil) formData.append('foto', dados.fotoPerfil);

    const response = await api.post('/api/usuarios/alunos', formData);
    return response.data;
  },

  confirmarEmail: async (email: string, codigo: number): Promise<void> => {
    await api.post('/api/usuarios/alunos/confirmar-email', { email, codigo });
  },

  reenviarCodigo: async (email: string): Promise<void> => {
    await api.post('/api/usuarios/alunos/reenviar-codigo', { email });
  },

  // Busca os dados do usuário logado (o backend identifica pelo token)
  buscarMeuPerfil: async (): Promise<PerfilUsuario> => {
    const response = await api.get('/api/usuarios/me');
    return response.data;
  },

  // Atualiza o usuário logado (sem enviar id)
  atualizarMeuPerfil: async (dados: AlunoAtualizacaoRequest): Promise<PerfilUsuario> => {
    const formData = new FormData();
    formData.append('nome', dados.nome);
    formData.append('matricula', dados.matricula);
    formData.append('email', dados.email);
    if (dados.fotoPerfil) formData.append('foto', dados.fotoPerfil);

    const response = await api.put<PerfilUsuario>('/api/usuarios/me', formData);
    return response.data;
  },

  desativarMinhaConta: async (): Promise<void> => {
    await api.delete('/api/usuarios/me');
  },
};
