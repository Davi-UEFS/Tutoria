import { api } from '../../../shared/services/api';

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

  atualizar: async (id: string | number, dados: AlunoAtualizacaoRequest) => {
    const formData = new FormData();
    formData.append('nome', dados.nome);
    formData.append('matricula', dados.matricula);
    formData.append('email', dados.email);
    if (dados.fotoPerfil) formData.append('foto', dados.fotoPerfil);

    const response = await api.put(`/api/usuarios/${id}`, formData);
    return response.data;
  },

  atualizarMe: async (dados: AlunoAtualizacaoRequest) => {
    const formData = new FormData();
    formData.append('nome', dados.nome);
    formData.append('matricula', dados.matricula);
    formData.append('email', dados.email);
    if (dados.fotoPerfil) formData.append('foto', dados.fotoPerfil);

    const response = await api.put(`/api/usuarios/me`, formData);
    return response.data;
  },
};