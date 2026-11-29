import { inflateRawSync } from 'node:zlib';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import {
  avaliarDireto, concluirSessao, configurarComponentes, criarCenario, criarUsuario,
  login, registrarChamada, type Cenario, type UsuarioTest,
} from '../support/cenarios.js';

const autenticado = (usuario: UsuarioTest) => ({ headers: { Authorization: `Bearer ${usuario.token}` } });

async function sessoesDoProblema(request: APIRequestContext, cenario: Cenario, problemaId: string) {
  const resposta = await request.get(`${API_URL}/api/problemas/${problemaId}/sessoes`, autenticado(cenario.tutor));
  await expect(resposta).toBeOK();
  const { content }: { content: { id: string; dataPlanejada: string }[] } = await resposta.json();
  return content.sort((a, b) => a.dataPlanejada.localeCompare(b.dataPlanejada));
}

async function prepararHistorico(request: APIRequestContext) {
  const cenario = await criarCenario(request, 1, 'DIRETA');
  const [aluno] = cenario.alunos;
  const papeis = await request.get(`${API_URL}/api/papeis`, autenticado(cenario.tutor));
  await expect(papeis).toBeOK();
  const [papel]: { id: string; nome: string }[] = await papeis.json();

  await configurarComponentes(request, cenario, false, false, 'DIRETA');
  await registrarChamada(request, cenario, [{ presente: true, papelId: papel.id }]);
  await avaliarDireto(request, cenario, aluno.id, 8);
  await concluirSessao(request, cenario);

  const alunoTardio = await criarUsuario(request, 'aluno');
  const ingresso = await request.post(`${API_URL}/api/turmas/inscricao`, {
    ...autenticado(alunoTardio), data: { codigoConvite: cenario.codigoConvite },
  });
  expect(ingresso.status()).toBe(201);

  const problemas = await request.get(`${API_URL}/api/turmas/${cenario.turmaId}/problemas`, autenticado(cenario.tutor));
  await expect(problemas).toBeOK();
  const listaProblemas: { id: string; titulo: string }[] = await problemas.json();
  const problema2 = listaProblemas.find(problema => problema.titulo === 'Problema 2');
  if (!problema2) throw new Error('Problema 2 não encontrado na turma de teste');

  const [, sessaoFalta] = await sessoesDoProblema(request, cenario, cenario.problemaId);
  const [sessaoSegundoProblema] = await sessoesDoProblema(request, cenario, problema2.id);

  const dataExtra = new Date(sessaoFalta.dataPlanejada);
  dataExtra.setUTCDate(dataExtra.getUTCDate() + 4);
  const novaSessao = await request.post(`${API_URL}/api/sessoes`, {
    ...autenticado(cenario.tutor),
    data: {
      problema: cenario.problemaId,
      dataPlanejada: dataExtra.toISOString().slice(0, 10),
      status: 'PLANEJADA',
      autoavaliacao: false,
      avaliacaoPares: false,
      modeloAvaliacao: 'DIRETA',
    },
  });
  expect(novaSessao.status()).toBe(201);
  const sessaoJustificada: { id: string; dataPlanejada: string } = await novaSessao.json();

  const atividades = [
    { sessao: sessaoFalta, problemaId: cenario.problemaId, presenca: { presente: false } },
    { sessao: sessaoJustificada, problemaId: cenario.problemaId, presenca: { presente: false, faltaJustificada: true } },
    { sessao: sessaoSegundoProblema, problemaId: problema2.id, presenca: { presente: true } },
  ];

  for (const { sessao, problemaId, presenca } of atividades) {
    const seguinte = {
      ...cenario, problemaId, sessaoId: sessao.id, dataPlanejada: sessao.dataPlanejada,
      alunos: [aluno, alunoTardio],
    };
    await configurarComponentes(request, seguinte, false, false, 'DIRETA');
    await registrarChamada(request, seguinte, [presenca, { presente: true }]);
    if (presenca.presente) await avaliarDireto(request, seguinte, aluno.id, 6);
    await avaliarDireto(request, seguinte, alunoTardio.id, 9);
    await concluirSessao(request, seguinte);
  }

  return { cenario, aluno, alunoTardio, problema2, papel, sessaoFalta, sessaoJustificada, sessaoSegundoProblema };
}

type Resultado = Awaited<ReturnType<typeof prepararHistorico>>;

async function conferirNotasPersistidas(request: APIRequestContext, resultado: Resultado, notaEditavel: number) {
  const { cenario, aluno, alunoTardio, sessaoFalta, sessaoJustificada, sessaoSegundoProblema } = resultado;
  const rota = `${API_URL}/api/alunos/me/turmas/${cenario.turmaId}/notas`;
  const principal = await request.get(rota, autenticado(aluno));
  await expect(principal).toBeOK();
  const notas = await principal.json();
  expect(notas.resumo).toMatchObject({ totalSessoes: 4, sessoesComNotaFinal: 3, mediaFinal: (notaEditavel / 2 + 6) / 2 });
  expect(notas.historico.map(({ sessaoId, notaFinal }: { sessaoId: string; notaFinal: number | null }) =>
    [sessaoId, notaFinal],
  )).toEqual(expect.arrayContaining([
    [cenario.sessaoId, notaEditavel], [sessaoFalta.id, 0],
    [sessaoJustificada.id, null], [sessaoSegundoProblema.id, 6],
  ]));
  expect(notas.historico).toHaveLength(4);

  const respostaTardio = await request.get(rota, autenticado(alunoTardio));
  await expect(respostaTardio).toBeOK();
  const tardio = await respostaTardio.json();
  expect(tardio.resumo).toMatchObject({ totalSessoes: 3, sessoesComNotaFinal: 3, mediaFinal: 9 });
  expect(tardio.historico.map(({ sessaoId }: { sessaoId: string }) => sessaoId).sort()).toEqual(
    [sessaoFalta.id, sessaoJustificada.id, sessaoSegundoProblema.id].sort(),
  );
}

// O XLSX é um ZIP. Lemos apenas as duas entradas XML usadas no resumo do relatório.
function lerEntradaXlsx(arquivo: Buffer, nome: string): string {
  const fim = arquivo.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (fim < 0) throw new Error('O relatório recebido não é um XLSX');
  let registro = arquivo.readUInt32LE(fim + 16);
  for (let i = 0; i < arquivo.readUInt16LE(fim + 10); i++) {
    const tamanhoNome = arquivo.readUInt16LE(registro + 28);
    const entrada = arquivo.toString('utf8', registro + 46, registro + 46 + tamanhoNome);
    if (entrada === nome) {
      const local = arquivo.readUInt32LE(registro + 42);
      const inicio = local + 30 + arquivo.readUInt16LE(local + 26) + arquivo.readUInt16LE(local + 28);
      const conteudo = arquivo.subarray(inicio, inicio + arquivo.readUInt32LE(registro + 20));
      const compressao = arquivo.readUInt16LE(registro + 10);
      if (compressao === 0) return conteudo.toString('utf8');
      if (compressao === 8) return inflateRawSync(conteudo).toString('utf8');
      throw new Error(`Compressão XLSX inesperada em ${nome}`);
    }
    registro += 46 + tamanhoNome + arquivo.readUInt16LE(registro + 30) + arquivo.readUInt16LE(registro + 32);
  }
  throw new Error(`Entrada ${nome} ausente no relatório`);
}

async function conferirResumoExcel(
  request: APIRequestContext, rota: string, resultado: Resultado, media: number,
) {
  const resposta = await request.get(`${rota}/excel`, {
    ...autenticado(resultado.cenario.tutor),
    params: { incluirPresenca: false, incluirDetalhes: false, incluirCargos: false },
  });
  expect(resposta.status()).toBe(200);
  const arquivo = await resposta.body();
  const textos = [...lerEntradaXlsx(arquivo, 'xl/sharedStrings.xml').matchAll(/<si><t[^>]*>([^<]*)<\/t><\/si>/g)]
    .map(([, valor]) => valor);
  const resumo = lerEntradaXlsx(arquivo, 'xl/worksheets/sheet1.xml');
  const valorCelula = (linha: string | undefined, coluna: string) =>
    linha?.match(new RegExp(`<c r="${coluna}[0-9]+"[^>]*><v>([^<]+)</v></c>`))?.[1];
  const linhas = resumo.match(/<row\b[^>]*>[\s\S]*?<\/row>/g) ?? [];
  expect(textos[Number(valorCelula(linhas[0], 'E'))]).toBe('Média Final');

  for (const [aluno, esperado] of [[resultado.aluno, media], [resultado.alunoTardio, 9]] as const) {
    const linha = linhas.find(row => textos[Number(valorCelula(row, 'B'))] === aluno.nome);
    expect(linha, `Linha do aluno ${aluno.nome} no relatório`).toBeDefined();
    expect(Number(valorCelula(linha, 'E'))).toBe(esperado);
  }
}

async function conferirDesempenho(page: Page, media: string, frequencia: string, notasDosProblemas: string[]) {
  await expect(page.getByRole('heading', { name: 'Desempenho', exact: true })).toBeVisible();
  await expect(page.getByText(media, { exact: true }).first()).toBeVisible();
  await expect(page.getByText(frequencia, { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Ver resultados', exact: true }).click();
  const dialogo = page.getByRole('dialog');
  for (const [indice, nota] of notasDosProblemas.entries()) {
    const problema = dialogo.getByText(`Problema ${indice + 1}`, { exact: true }).locator('..');
    await expect(problema.getByText(`Nota: ${nota} / 10`, { exact: true })).toBeVisible();
  }
}

test('D05 - consulta, edita e exporta o histórico sem misturar os alunos', async ({ page, request, browser }) => {
  test.setTimeout(120_000);
  const resultado = await prepararHistorico(request);
  const { cenario, aluno, alunoTardio, problema2, papel } = resultado;
  await conferirNotasPersistidas(request, resultado, 8);

  await login(page, aluno);
  await page.goto('/aluno/desempenho');
  await conferirDesempenho(page, '5', '50%', ['4,0', '6,0']);

  const paginaTutor = await browser.newPage();
  try {
    await login(paginaTutor, cenario.tutor);
    const raizHistorico = `/turmas/${cenario.turmaId}/turma/alunos`;
    await paginaTutor.goto(`${raizHistorico}/${aluno.id}`);
    const historico = paginaTutor.getByRole('region', { name: 'Histórico de desempenho do aluno' });
    await expect(historico.getByText(aluno.nome, { exact: true })).toBeVisible();
    await expect(historico.getByText('Freq. 50%', { exact: true })).toBeVisible();
    await expect(historico.getByTitle('Nota final da sessão')).toHaveText(['8,00', '0,00', '6,00']);
    await expect(historico.getByText('Nota desconsiderada', { exact: true })).toBeVisible();
    await expect(historico.getByText(papel.nome, { exact: true })).toBeVisible();
    const primeiroProblema = historico.getByRole('article').filter({ has: paginaTutor.getByRole('heading', { name: 'Problema 1' }) });
    await primeiroProblema.getByText('Detalhes e edição', { exact: true }).first().click();
    await expect(primeiroProblema.getByText('Nota do tutor: 8,00 / 10', { exact: true })).toBeVisible();
    await primeiroProblema.getByRole('button', { name: 'Editar notas desta sessão' }).first().click();

    const campoNota = paginaTutor.getByRole('textbox', { name: 'Nota do tutor (0 a 10)' });
    await expect(campoNota).toHaveValue('8');
    await campoNota.fill('10');
    await campoNota.press('Tab');
    await expect(paginaTutor.getByText('Nota final da sessão: 10,00', { exact: true })).toBeVisible();
    await paginaTutor.goBack();
    await expect(historico.getByTitle('Nota final da sessão')).toHaveText(['10,00', '0,00', '6,00']);
    await expect(historico.getByText('5,50', { exact: true })).toBeVisible();

    await paginaTutor.goto(`${raizHistorico}/${alunoTardio.id}`);
    await expect(historico.getByText(alunoTardio.nome, { exact: true })).toBeVisible();
    await expect(historico.getByText('Freq. 100%', { exact: true })).toBeVisible();
    await expect(historico.getByTitle('Nota final da sessão')).toHaveText(['9,00', '9,00', '9,00']);
    await paginaTutor.reload();
    await expect(historico.getByTitle('Nota final da sessão')).toHaveText(['9,00', '9,00', '9,00']);
  } finally {
    await paginaTutor.close();
  }

  await page.reload();
  await conferirDesempenho(page, '5,5', '50%', ['5,0', '6,0']);
  await conferirNotasPersistidas(request, resultado, 10);

  const relatorios = `${API_URL}/api/relatorios/turmas/${cenario.turmaId}`;
  await conferirResumoExcel(request, relatorios, resultado, 5.5);
  await conferirResumoExcel(request, `${relatorios}/problemas/${cenario.problemaId}`, resultado, 5);
  await conferirResumoExcel(request, `${relatorios}/problemas/${problema2.id}`, resultado, 6);
});
