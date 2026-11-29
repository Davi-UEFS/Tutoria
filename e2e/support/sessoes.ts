import {
  expect,
  type APIRequestContext,
} from '@playwright/test';

import { API_URL } from './ambiente.js';

export type StatusSessao =
    | 'PLANEJADA'
    | 'EM_ANDAMENTO'
    | 'CONCLUIDA'
    | 'ARQUIVADA';

export type ModeloAvaliacao = 'RUBRICAS' | 'DIRETA';

export interface DadosSessao {
  problema: string;
  dataPlanejada: string;
  status: StatusSessao;
  autoavaliacao: boolean;
  avaliacaoPares: boolean;
  modeloAvaliacao?: ModeloAvaliacao;
}

export interface SessaoTeste {
  id: string;
  problemaId: string;
  nomeTurma: string;
  dataPlanejada: string;
  status: StatusSessao;
  autoavaliacao: boolean;
  avaliacaoPares: boolean;
  modeloAvaliacao: ModeloAvaliacao;
}

// Cria uma sessão pela API.
export async function criarSessao(
    request: APIRequestContext,
    tokenTutor: string,
    dados: DadosSessao
): Promise<SessaoTeste> {
  const resposta = await request.post(
      `${API_URL}/api/sessoes`,
      {
        headers: {
          Authorization: `Bearer ${tokenTutor}`,
        },
        data: dados,
      }
  );

  expect(resposta.status()).toBe(201);

  const sessao: SessaoTeste = await resposta.json();

  expect(sessao.id).toBeTruthy();

  return sessao;
}

// Consulta uma sessão existente.
export async function buscarSessao(
    request: APIRequestContext,
    token: string,
    sessaoId: string
): Promise<SessaoTeste> {
  const resposta = await request.get(
      `${API_URL}/api/sessoes/${sessaoId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
  );

  await expect(resposta).toBeOK();

  return await resposta.json();
}

// Atualiza uma sessão pela API.
export async function atualizarSessao(
    request: APIRequestContext,
    tokenTutor: string,
    sessaoId: string,
    dados: DadosSessao
): Promise<SessaoTeste> {
  const resposta = await request.put(
      `${API_URL}/api/sessoes`,
      {
        headers: {
          Authorization: `Bearer ${tokenTutor}`,
        },
        data: {
          sessao: sessaoId,
          ...dados,
        },
      }
  );

  expect(resposta.status()).toBe(200);

  const sessao: SessaoTeste = await resposta.json();

  expect(sessao.id).toBe(sessaoId);

  return sessao;
}

// Altera somente o status, preservando os demais dados.
export async function alterarStatusSessao(
    request: APIRequestContext,
    tokenTutor: string,
    sessao: SessaoTeste,
    status: StatusSessao
): Promise<SessaoTeste> {
  const atualizada = await atualizarSessao(
      request,
      tokenTutor,
      sessao.id,
      {
        problema: sessao.problemaId,
        dataPlanejada: sessao.dataPlanejada,
        status,
        autoavaliacao: sessao.autoavaliacao,
        avaliacaoPares: sessao.avaliacaoPares,
        modeloAvaliacao: sessao.modeloAvaliacao,
      }
  );

  expect(atualizada.status).toBe(status);

  return atualizada;
}

// Conclui uma sessão, passando pelo estado em andamento.
export async function concluirSessao(
    request: APIRequestContext,
    tokenTutor: string,
    sessao: SessaoTeste
): Promise<SessaoTeste> {
  const emAndamento = await alterarStatusSessao(
      request,
      tokenTutor,
      sessao,
      'EM_ANDAMENTO'
  );

  const concluida = await alterarStatusSessao(
      request,
      tokenTutor,
      emAndamento,
      'CONCLUIDA'
  );

  return concluida;
}