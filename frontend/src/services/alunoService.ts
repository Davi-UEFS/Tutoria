import axios from 'axios';


// URL base da API Spring Boot
const API_URL = 'http://localhost:8080/api/alunos';


export interface AlunoCadastroRequest {
  nome: string;
  email: string;
  senha?: string;
  fotoPerfil: File | null;
}


export const alunoService = {
  cadastrar: async (dados: AlunoCadastroRequest & { matricula?: string }) => {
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
  }
};
