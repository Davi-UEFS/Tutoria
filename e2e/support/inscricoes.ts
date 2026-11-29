import { expect, type APIRequestContext } from '@playwright/test';
import { API_URL } from './ambiente.js';

export interface InscricaoTeste {
  aluno_id: string;
  turma_id: string;
  nomeTurma: string;
  nomeDisciplina: string;
  ativa: boolean;
}

export async function listarInscricoesAtivas(
    request: APIRequestContext,
    tokenAluno: string
): Promise<InscricaoTeste[]> {
  const resposta = await request.get(
      `${API_URL}/api/me/turmas`,
      {
        headers: {
          Authorization: `Bearer ${tokenAluno}`,
        },
        params: {
          ativa: true,
          page: 0,
          size: 100,
        },
      }
  );

  await expect(resposta).toBeOK();

  const pagina = await resposta.json();

  return pagina.content;
}

export async function verificarInscricao(
    request: APIRequestContext,
    tokenAluno: string,
    turmaId: string,
    quantidadeEsperada = 1
): Promise<void> {
  const inscricoes = await listarInscricoesAtivas(
      request,
      tokenAluno
  );

  const inscricoesDaTurma = inscricoes.filter(
      inscricao => inscricao.turma_id === turmaId
  );

  expect(inscricoesDaTurma).toHaveLength(quantidadeEsperada);
}

export async function inscreverAluno(
    request: APIRequestContext,
    tokenAluno: string,
    codigoConvite: string
): Promise<InscricaoTeste> {
  const resposta = await request.post(
      `${API_URL}/api/turmas/inscricao`,
      {
        headers: {
          Authorization: `Bearer ${tokenAluno}`,
        },
        data: { codigoConvite },
      }
  );

  await expect(resposta).toBeOK();

  return resposta.json();
}