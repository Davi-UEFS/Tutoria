import { randomUUID } from 'node:crypto';
import { expect, type APIRequestContext } from '@playwright/test';
import { API_URL } from './ambiente.js';
import { autorizacao, type UsuarioTeste } from './usuarios-caso1.js';

export interface RubricaTeste {
  p0: string;
  p25: string;
  p50: string;
  p75: string;
  p100: string;
}

export interface DadosModeloTeste {
  nome: string;
  codigoDisciplina: string;
  criterios: {
    nome: string;
    descricao: string;
    pesoPadrao: number;
    rubrica: RubricaTeste;
  }[];
}

export interface ModeloTeste extends DadosModeloTeste {
  id: string;
  quantidadeCriterios: number;
  criterios: (DadosModeloTeste['criterios'][number] & { id: string })[];
}

export interface DadosTurmaTeste {
  nome: string;
  nomeDisciplina: string;
  dataInicioPeriodo: string;
  dataFimPeriodo: string;
  cargaHoraria: number;
  professorId: string;
  modeloEstruturalId: string;
  criteriosConfigurados: { criterioModeloId: string; peso: number; ehBonus: boolean }[];
  pesoTutor: number;
  pesoAutovaliacao: number;
  pesoAvaliacaoPares: number;
  bonusPapelMaximo: number;
  autoavaliacao: boolean;
  avaliacaoPares: boolean;
}

export interface TurmaTeste {
  id: string;
  nome: string;
  nomeDisciplina: string;
  professorId: string;
  codigoConvite: string;
  modeloId: string;
  ativa: boolean;
}

export interface InscricaoTeste {
  aluno_id: string;
  turma_id: string;
  tutorNome: string;
  nomeTurma: string;
  nomeDisciplina: string;
  problemaAtual: string | null;
  dataIngresso: string;
  ativa: boolean;
}

// Também pode alimentar formulários pela interface, sem criar registros por API.
export function criarDadosModelo(alteracoes: Partial<DadosModeloTeste> = {}): DadosModeloTeste {
  const identificador = randomUUID();
  return {
    nome: `Modelo E2E ${identificador}`,
    codigoDisciplina: `E2E-${identificador}`,
    criterios: [{
      nome: 'Participação',
      descricao: 'Contribuição durante a sessão',
      pesoPadrao: 100,
      rubrica: {
        p0: 'Não participa',
        p25: 'Participa pouco',
        p50: 'Participa parcialmente',
        p75: 'Participa bem',
        p100: 'Participa plenamente',
      },
    }],
    ...alteracoes,
  };
}

export async function criarModelo(
  request: APIRequestContext,
  admin: Pick<UsuarioTeste, 'token'>,
  alteracoes: Partial<DadosModeloTeste> = {},
): Promise<ModeloTeste> {
  const resposta = await request.post(`${API_URL}/api/modelos`, {
    headers: autorizacao(admin), data: criarDadosModelo(alteracoes),
  });
  expect(resposta.status(), 'Criação do modelo de preparação').toBe(201);
  return resposta.json();
}

function dataRelativa(dias: number): string {
  const data = new Date();
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

export async function criarTurma(
  request: APIRequestContext,
  tutor: Pick<UsuarioTeste, 'id' | 'token'>,
  modelo: ModeloTeste,
  alteracoes: Partial<DadosTurmaTeste> = {},
): Promise<TurmaTeste> {
  const dados: DadosTurmaTeste = {
    nome: `Turma E2E ${randomUUID()}`,
    nomeDisciplina: modelo.codigoDisciplina,
    dataInicioPeriodo: dataRelativa(-15),
    dataFimPeriodo: dataRelativa(15),
    cargaHoraria: 60,
    professorId: tutor.id,
    modeloEstruturalId: modelo.id,
    criteriosConfigurados: modelo.criterios.map(criterio => ({
      criterioModeloId: criterio.id, peso: criterio.pesoPadrao, ehBonus: false,
    })),
    pesoTutor: 50,
    pesoAutovaliacao: 25,
    pesoAvaliacaoPares: 25,
    bonusPapelMaximo: 1,
    autoavaliacao: true,
    avaliacaoPares: true,
    ...alteracoes,
  };
  const resposta = await request.post(`${API_URL}/api/turmas`, {
    headers: autorizacao(tutor), data: dados,
  });
  expect(resposta.status(), 'Criação da turma de preparação').toBe(201);
  return resposta.json();
}

export async function inscreverAluno(
  request: APIRequestContext,
  aluno: Pick<UsuarioTeste, 'token'>,
  codigoConvite: string,
): Promise<InscricaoTeste> {
  const resposta = await request.post(`${API_URL}/api/turmas/inscricao`, {
    headers: autorizacao(aluno), data: { codigoConvite },
  });
  expect(resposta.status(), 'Inscrição do aluno de preparação').toBe(201);
  return resposta.json();
}

// Selecionar este arquivo em um formulário não faz upload por si só.
export function criarFotoLocal(): { name: string; mimeType: string; buffer: Buffer } {
  return {
    name: 'foto-e2e.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
  };
}
