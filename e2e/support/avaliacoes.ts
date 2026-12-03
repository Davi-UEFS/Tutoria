import { expect, type APIRequestContext } from '@playwright/test';
import { API_URL } from './ambiente.js';

export async function liberarAvaliacoes(
    request: APIRequestContext,
    tokenTutor: string,
    sessaoId: string,
    autoavaliacaoAberta = true,
    avaliacaoParesAberta = true
) {
  const resposta = await request.put(`${API_URL}/api/sessoes/${sessaoId}/avaliacoes/liberacao`, {
    headers: {
      Authorization: `Bearer ${tokenTutor}`,
    },
    data: { autoavaliacaoAberta, avaliacaoParesAberta },
  });

  expect(resposta.status()).toBe(200);
}

export async function registrarChamada(
    request: APIRequestContext,
    tokenTutor: string,
    sessaoId: string,
    alunosIds: string[]
) {
  const resposta = await request.post(`${API_URL}/api/chamada`, {
    headers: {
      Authorization: `Bearer ${tokenTutor}`,
    },
    data: {
      sessaoId,
      participacoes: alunosIds.map(alunoId => ({
        alunoId,
        presente: true,
        faltaJustificada: false,
        papelId: null,
        observacaoIndividual: null,
      })),
    },
  });

  expect(resposta.status()).toBe(200);
}

export async function avaliarAluno(
    request: APIRequestContext,
    tokenTutor: string,
    sessaoId: string,
    alunoId: string,
    criteriosIds: string[]
) {
  const resposta = await request.put(
      `${API_URL}/api/sessoes/${sessaoId}/avaliacoes/${alunoId}`,
      {
        headers: {
          Authorization: `Bearer ${tokenTutor}`,
        },
        data: {
          itens: criteriosIds.map(criterioModeloId => ({
            criterioModeloId,
            nivelOrdem: 5,
          })),
          nivelAvaliacaoPapel: null,
        },
      }
  );

  expect(resposta.status()).toBe(200);

  return resposta.json();
}

export async function enviarAutoavaliacao(
    request: APIRequestContext,
    tokenAluno: string,
    sessaoId: string,
    nota: number
) {
  const resposta = await request.put(
      `${API_URL}/api/sessoes/${sessaoId}/avaliacoes/autoavaliacao`,
      {
        headers: {
          Authorization: `Bearer ${tokenAluno}`,
        },
        data: {
          nota,
          justificativa: 'Autoavaliação E2E',
        },
      }
  );

  expect(resposta.status()).toBe(201);
}

export async function enviarAvaliacaoPar(
    request: APIRequestContext,
    tokenAluno: string,
    sessaoId: string,
    avaliadoId: string,
    nota: number
) {
  const resposta = await request.put(
      `${API_URL}/api/sessoes/${sessaoId}/avaliacoes/pares`,
      {
        headers: {
          Authorization: `Bearer ${tokenAluno}`,
        },
        data: {
          avaliacoes: [
            {
              avaliadoId,
              nota,
              justificativa: 'Avaliação por pares E2E',
            },
          ],
        },
      }
  );

  expect(resposta.status()).toBe(201);
}

export async function buscarAvaliacaoAluno(
    request: APIRequestContext,
    tokenTutor: string,
    sessaoId: string,
    alunoId: string
) {
  const resposta = await request.get(
      `${API_URL}/api/sessoes/${sessaoId}/avaliacoes/${alunoId}`,
      {
        headers: {
          Authorization: `Bearer ${tokenTutor}`,
        },
      }
  );

  expect(resposta.status()).toBe(200);

  return resposta.json();
}