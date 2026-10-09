import { api } from "../../../shared/services/api";

export interface ModeloEstruturalResponse {
  id: string;
  nome: string;
  codigoDisciplina: string;
}

const getHeaders = () => {
  const token = localStorage.getItem('@token') || localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : '',
  };
};

export const modeloService = {
  listarModelos: async (): Promise<ModeloEstruturalResponse[]> => {
    const response = await api.get('/api/modelos', {
      headers: getHeaders(),
    });
    return response.data.content || [];
  },
};