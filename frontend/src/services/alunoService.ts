import axios from 'axios';


// URL base da API Spring Boot
const API_URL = 'http://localhost:8080/api/alunos';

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
    
    if (dados.fotoPerfil) {
      formData.append('foto', dados.fotoPerfil);
    }

    const response = await axios.post(API_URL, formData);
    return response.data;
  },

  atualizar: async (id: string | number, dados: AlunoAtualizacaoRequest) => {
    const formData = new FormData();
    formData.append('nome', dados.nome);
    formData.append('matricula', dados.matricula);
    formData.append('email', dados.email);
    
    if (dados.fotoPerfil) {
      formData.append('foto', dados.fotoPerfil);
    }

    // Alterado para a rota centralizada do UsuarioController (/api/usuarios/{id})
    const response = await axios.put(`http://localhost:8080/api/usuarios/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }
};