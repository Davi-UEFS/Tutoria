import { expect, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { API_URL } from './ambiente.js';

export interface CriterioModeloTeste {
  id: string;
  nome: string;
  pesoPadrao: number;
}

export interface ModeloTeste {
  id: string;
  nome: string;
  codigoDisciplina: string;
  criterios: CriterioModeloTeste[];
}

export async function criarModelo(
    request: APIRequestContext,
    token: string
): Promise<ModeloTeste> {
  const identificador = randomUUID().slice(0, 8);

  const rubrica = {
    p0: 'Não apresentou desempenho',
    p25: 'Desempenho insuficiente',
    p50: 'Desempenho regular',
    p75: 'Bom desempenho',
    p100: 'Excelente desempenho',
  };

  const resposta = await request.post(`${API_URL}/api/modelos`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    data: {
      nome: `Modelo E2E ${identificador}`,
      codigoDisciplina: `E2E${identificador}`,
      criterios: [
        {
          nome: 'Participação',
          pesoPadrao: 40,
          descricao: 'Participação nas discussões',
          rubrica,
        },
        {
          nome: 'Colaboração',
          pesoPadrao: 30,
          descricao: 'Colaboração com a equipe',
          rubrica,
        },
        {
          nome: 'Entrega',
          pesoPadrao: 30,
          descricao: 'Qualidade das entregas',
          rubrica,
        },
      ],
    },
  });

  await expect(resposta).toBeOK();
  return await resposta.json();
}