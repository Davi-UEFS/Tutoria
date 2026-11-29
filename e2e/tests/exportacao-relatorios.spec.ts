import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import {
  atualizarDecisao, avaliarDireto, concluirSessao, configurarComponentes, criarCenario,
  login, registrarChamada, submeterAutoavaliacao, submeterPares,
} from '../support/cenarios.js';
import { lerEntradaXlsx } from '../support/xlsx.js';

const casos = [
  { escopo: 'turma', formato: 'xlsx', presenca: true, detalhes: true },
  { escopo: 'turma', formato: 'pdf', presenca: true, detalhes: false },
  { escopo: 'problema', formato: 'xlsx', presenca: false, detalhes: false },
  { escopo: 'problema', formato: 'pdf', presenca: false, detalhes: true },
] as const;

type Caso = typeof casos[number];
const legenda = 'Nota foi desconsiderada pelo tutor.';

async function prepararNotas(request: APIRequestContext) {
  const cenario = await criarCenario(request, 2, 'DIRETA');
  const [aluno, colega] = cenario.alunos;
  const headers = { Authorization: `Bearer ${cenario.tutor.token}` };
  await registrarChamada(request, cenario);
  await avaliarDireto(request, cenario, aluno.id, 8);
  await avaliarDireto(request, cenario, colega.id, 9);
  await submeterAutoavaliacao(request, cenario, aluno, 4);
  await submeterPares(request, cenario, colega, aluno.id, 6);
  await atualizarDecisao(request, cenario, aluno.id, true, true);
  await concluirSessao(request, cenario);

  const problemas = await request.get(`${API_URL}/api/turmas/${cenario.turmaId}/problemas`, { headers });
  expect(problemas.status()).toBe(200);
  const lista: { id: string; titulo: string }[] = await problemas.json();
  const problema2 = lista.find(problema => problema.titulo === 'Problema 2');
  if (!problema2) throw new Error('Problema 2 não encontrado na turma de teste');
  const sessoes = await request.get(`${API_URL}/api/problemas/${problema2.id}/sessoes`, { headers });
  expect(sessoes.status()).toBe(200);
  const { content: [sessao] } = await sessoes.json();
  const segundo = { ...cenario, problemaId: problema2.id, sessaoId: sessao.id, dataPlanejada: sessao.dataPlanejada };
  await configurarComponentes(request, segundo, false, false, 'DIRETA');
  await registrarChamada(request, segundo);
  await avaliarDireto(request, segundo, aluno.id, 6);
  await avaliarDireto(request, segundo, colega.id, 9);
  await concluirSessao(request, segundo);
  return cenario;
}

async function selecionarOpcao(page: Page, campo: Locator, nome: string) {
  await campo.click();
  await page.getByRole('option', { name: nome, exact: true }).click();
}

function lerPlanilha(arquivo: Buffer, indice: number, textos: string[]) {
  const xml = lerEntradaXlsx(arquivo, `xl/worksheets/sheet${indice}.xml`);
  return [...xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map(([, linha]) =>
    [...linha.matchAll(/<c\b([^>]*?)(?<!\/)>([\s\S]*?)<\/c>/g)].map(([, atributos, conteudo]) => {
      const valor = conteudo.match(/<v>([^<]*)<\/v>/)?.[1];
      return {
        valor: atributos.includes('t="s"') ? textos[Number(valor)] : valor,
        estilo: Number(atributos.match(/\bs="(\d+)"/)?.[1] ?? 0),
      };
    }),
  );
}

function conferirExcel(arquivo: Buffer, caso: Caso, nome: string) {
  expect(lerEntradaXlsx(arquivo, 'xl/workbook.xml')).toContain(
    caso.escopo === 'turma' ? 'Resumo da Turma' : 'Resumo do Problema',
  );
  const textos = [...lerEntradaXlsx(arquivo, 'xl/sharedStrings.xml').matchAll(/<si><t[^>]*>([^<]*)<\/t><\/si>/g)]
    .map(([, valor]) => valor);
  const [cabecalho, ...linhas] = lerPlanilha(arquivo, 1, textos);
  const titulos = cabecalho.map(celula => celula.valor);
  const aluno = linhas.find(linha => linha[1]?.valor === nome);
  expect(aluno).toBeDefined();
  expect(Number(aluno?.[titulos.indexOf('Média Final')]?.valor)).toBe(caso.escopo === 'turma' ? 7 : 8);
  expect(titulos.includes('Frequência (%)')).toBe(caso.presenca);
  expect(titulos.includes('Média Autoavaliações')).toBe(caso.detalhes);

  const historico = lerPlanilha(arquivo, 2, textos);
  const sessoes = historico.filter(linha => linha[0]?.valor === nome);
  expect(sessoes.map(linha => linha[3]?.valor).sort()).toEqual(
    caso.escopo === 'turma' ? ['Problema 1', 'Problema 2'] : ['Problema 1'],
  );
  expect(sessoes.map(linha => Number(linha.at(-1)?.valor)).sort()).toEqual(
    caso.escopo === 'turma' ? [6, 8] : [8],
  );
  expect(textos.some(valor => valor.startsWith(legenda))).toBe(caso.detalhes);
  if (!caso.detalhes) return;

  const estilos = lerEntradaXlsx(arquivo, 'xl/styles.xml');
  const xfs = estilos.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)?.[1]?.match(/<xf\b[^>]*>/g) ?? [];
  const preenchimentos = estilos.match(/<fills\b[^>]*>([\s\S]*?)<\/fills>/)?.[1]?.match(/<fill>[\s\S]*?<\/fill>/g) ?? [];
  const colunasHistorico = historico[0].map(celula => celula.valor);
  const primeiraSessao = sessoes.find(linha => linha[3]?.valor === 'Problema 1');
  for (const [tituloResumo, tituloSessao, esperado] of [
    ['Média Autoavaliações', 'Autoavaliação', 4],
    ['Média por Pares', 'Avaliação por Pares', 6],
  ] as const) {
    for (const celula of [
      aluno?.[titulos.indexOf(tituloResumo)],
      primeiraSessao?.[colunasHistorico.indexOf(tituloSessao)],
    ]) {
      expect(Number(celula?.valor)).toBe(esperado);
      const fillId = Number(xfs[celula?.estilo ?? -1]?.match(/\bfillId="(\d+)"/)?.[1]);
      expect(preenchimentos[fillId]).toMatch(/rgb="(?:FF)?FFF7D6"/i);
    }
  }
}

// Extrai texto dos streams Flate e das strings literais que o OpenPDF escreve nos relatórios.
function conteudoPdf(arquivo: Buffer) {
  const pdf = arquivo.toString('latin1');
  expect(pdf.startsWith('%PDF-')).toBe(true);
  const decoder = new TextDecoder('windows-1252');
  const streams = [...pdf.matchAll(/<<[^<>]*\/Filter\s*\/FlateDecode[^<>]*>>\s*stream\r?\n/g)]
    .map(match => {
      const tamanho = Number(match[0].match(/\/Length\s+(\d+)/)?.[1]);
      const inicio = match.index + match[0].length;
      return inflateSync(arquivo.subarray(inicio, inicio + tamanho)).toString('latin1');
    })
    .filter(conteudo => /\bBT\b/.test(conteudo));
  expect(streams.length).toBeGreaterThanOrEqual(2);
  const textos = streams.map(stream =>
    [...stream.matchAll(/\(((?:\\.|[^\\()])*)\)\s*Tj/g)].map(([, literal]) => {
      const bytes = literal.replace(/\\([0-7]{1,3}|[nrtbf\\()])/g, (_, escape: string) => {
        const controles: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' };
        return /^[0-7]/.test(escape) ? String.fromCharCode(parseInt(escape, 8)) : controles[escape] ?? escape;
      });
      return decoder.decode(Buffer.from(bytes, 'latin1'));
    }),
  );
  return { streams, textos };
}

function conferirPdf(arquivo: Buffer, caso: Caso, nome: string) {
  const { streams, textos: [resumo, historico] } = conteudoPdf(arquivo);
  expect(resumo).toContain(caso.escopo === 'turma' ? 'Relatório Consolidado da Turma' : 'Relatório do Problema');
  expect(resumo).toContain('Média Final');
  expect(resumo.includes('Frequência (%)')).toBe(caso.presenca);
  expect(resumo.includes('Média Autoavaliações')).toBe(caso.detalhes);
  const dados = resumo.indexOf(nome);
  expect(dados).toBeGreaterThan(-1);
  const quantidadeSessoes = caso.escopo === 'turma' ? '2' : '1';
  expect(resumo.slice(dados + 1, dados + 6)).toEqual(caso.detalhes
    ? [quantidadeSessoes, quantidadeSessoes, '8,00', '4,00', '6,00']
    : [quantidadeSessoes, quantidadeSessoes, '100,00%', '0', '7,00']);
  if (caso.detalhes) expect(resumo[dados + 6]).toBe('8,00');
  expect(historico).toContain('Histórico Detalhado');
  expect(historico).toContain('Problema 1');
  expect(historico.includes('Problema 2')).toBe(caso.escopo === 'turma');
  expect(historico.includes('Presença')).toBe(caso.presenca);
  expect(historico.join(' ')).toContain(nome);
  expect(resumo.join(' ').includes(legenda)).toBe(caso.detalhes);
  if (caso.detalhes) {
    expect(historico).toContain('4,00');
    expect(historico).toContain('6,00');
    expect(streams[0]).toMatch(/1 0\.96\d* 0\.83\d* rg/);
    expect(streams[1]).toMatch(/1 0\.96\d* 0\.83\d* rg/);
  }
}

for (const caso of casos) {
  test(`D08 - exporta ${caso.escopo} em ${caso.formato.toUpperCase()}`, async ({ page, request }) => {
    test.setTimeout(90_000);
    const cenario = await prepararNotas(request);
    await login(page, cenario.tutor);
    await expect(page).toHaveURL('/professor/turmas');
    await page.goto(`/turmas/${cenario.turmaId}`);
    await page.getByRole('button', { name: 'Gerar Relatório', exact: true }).click();
    const dialogo = page.getByRole('dialog', { name: 'Gerar Relatório' });
    await selecionarOpcao(page, dialogo.getByRole('combobox', { name: 'Escopo' }),
      caso.escopo === 'turma' ? 'Por turma' : 'Por problema');
    if (caso.escopo === 'problema') {
      await selecionarOpcao(page, dialogo.getByRole('combobox', { name: 'Problema', exact: true }), 'Problema 1');
    }
    await selecionarOpcao(page, dialogo.getByRole('combobox', { name: 'Formato' }),
      caso.formato === 'xlsx' ? 'Excel (.xlsx)' : 'PDF (.pdf)');
    await dialogo.getByRole('switch', { name: 'Incluir presença' }).setChecked(caso.presenca, { timeout: 10_000 });
    await dialogo.getByRole('switch', { name: 'Incluir detalhes' }).setChecked(caso.detalhes, { timeout: 10_000 });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      dialogo.getByRole('button', { name: 'Baixar Relatório' }).click(),
    ]);
    expect(await download.failure()).toBeNull();
    expect(download.suggestedFilename()).toBe(`relatorio-turma-${cenario.turmaId}.${caso.formato}`);
    const arquivo = await readFile(await download.path());
    if (caso.formato === 'xlsx') conferirExcel(arquivo, caso, cenario.alunos[0].nome);
    else conferirPdf(arquivo, caso, cenario.alunos[0].nome);
  });
}
