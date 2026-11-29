import { test, expect } from '../support/fixtures.js';
import { API_URL } from '../support/ambiente.js';
import { criarContextoAutenticado } from '../support/autenticacao-caso1.js';
import { autorizacao, criarTutor } from '../support/usuarios-caso1.js';
import { criarDadosModelo, criarModelo, type DadosModeloTeste } from '../support/cenarios-caso1.js';
import { esperarResposta, preencherModelo, vigiarEnviosInvalidos } from '../support/interface.js';

function dadosValidos(): DadosModeloTeste {
  const dados = criarDadosModelo();
  return { ...dados, codigoDisciplina: dados.codigoDisciplina.toUpperCase() };
}

/*
ESTE TESTE TESTA A US11.
O administrador cadastra um modelo completo e o reabre após recarregar a listagem.
Espera HTTP 201 e persistência dos campos, critério, peso e cinco níveis de rubrica.
Em outra sessão, confere que um tutor consegue selecionar esse modelo ao criar turma.
*/
test('A05: modelo cadastrado persiste com rubricas e fica disponível ao tutor', async ({ paginaAutenticada: page, usuario, request, browser }) => {
  test.setTimeout(60_000);
  const dados = dadosValidos();
  await page.goto('/admin/modelos/novo', { waitUntil: 'domcontentloaded' });
  await preencherModelo(page, dados);
  const resposta = esperarResposta(page, '/api/modelos', 'POST');
  await page.getByRole('button', { name: 'Cadastrar e continuar', exact: true }).click();
  const cadastro = await resposta;
  expect(cadastro.status()).toBe(201);
  const modelo = await cadastro.json();
  await expect(page).toHaveURL('/admin/modelos');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('Pesquisar modelo...', { exact: true }).fill(dados.nome);
  const card = page.locator('.MuiCard-root').filter({ hasText: dados.nome });
  await expect(card).toHaveCount(1);
  await card.getByRole('button', { name: 'Editar', exact: true }).click();
  await expect(page).toHaveURL(`/admin/modelos/editar/${modelo.id}`);
  await expect(page.getByPlaceholder('Ex: Modelo Padrão Algoritmos I', { exact: true })).toHaveValue(dados.nome);
  await expect(page.getByPlaceholder('Ex: EXA854', { exact: true })).toHaveValue(dados.codigoDisciplina);
  await expect(page.getByPlaceholder('Ex: Assiduidade', { exact: true })).toHaveValue(dados.criterios[0].nome);
  await expect(page.getByPlaceholder('Detalhe o objetivo avaliativo deste segmento...', { exact: true })).toHaveValue(dados.criterios[0].descricao);
  await expect(page.getByPlaceholder('0', { exact: true })).toHaveValue('100');
  await page.getByRole('button', { name: /rubrica/i }).click();
  const dialogo = page.getByRole('dialog');
  for (const [indice, texto] of Object.values(dados.criterios[0].rubrica).entries()) {
    await expect(dialogo.getByPlaceholder('Descrição do nível esperado...', { exact: true }).nth(indice)).toHaveValue(texto);
  }
  await dialogo.getByRole('button', { name: 'Cancelar', exact: true }).click();
  const consulta = await request.get(`${API_URL}/api/modelos/${modelo.id}`, { headers: autorizacao(usuario) });
  expect(consulta.status()).toBe(200);
  expect(await consulta.json()).toMatchObject({ ...dados });

  const tutor = await criarTutor(request);
  const contexto = await criarContextoAutenticado(browser, request, tutor);
  try {
    const paginaTutor = await contexto.newPage();
    await paginaTutor.goto('/turmas/criar', { waitUntil: 'domcontentloaded' });
    await paginaTutor.getByRole('combobox').click();
    const opcao = paginaTutor.getByRole('option', { name: `${dados.nome} (${dados.codigoDisciplina})`, exact: true });
    await expect(opcao).toBeVisible();
    await opcao.click();
    await expect(paginaTutor.getByRole('combobox')).toContainText(dados.nome);
  } finally {
    await contexto.close();
  }
});

const erroCriterio = 'Todos os critérios devem ter nome, descrição, peso e as cinco rubricas preenchidos.';
const campos = [
  { nome: 'nome do modelo', placeholder: 'Ex: Modelo Padrão Algoritmos I', erro: 'O nome do modelo é obrigatório.' },
  { nome: 'código da disciplina', placeholder: 'Ex: EXA854', erro: 'O código da disciplina é obrigatório.' },
  { nome: 'nome do critério', placeholder: 'Ex: Assiduidade', erro: erroCriterio },
  { nome: 'descrição do critério', placeholder: 'Detalhe o objetivo avaliativo deste segmento...', erro: erroCriterio },
  { nome: 'peso do critério', placeholder: '0', erro: erroCriterio },
];

/*
ESTE BLOCO TESTA A US11.
Para cada item em campos, preenche um modelo válido e apaga somente aquele campo.
Espera a mensagem de obrigatoriedade, permanência no formulário e nenhum POST de cadastro.
*/
for (const campo of campos) {
  test(`A05: impede cadastro sem ${campo.nome}`, async ({ paginaAutenticada: page }) => {
    const envios = await vigiarEnviosInvalidos(page, '/api/modelos');
    await page.goto('/admin/modelos/novo', { waitUntil: 'domcontentloaded' });
    await preencherModelo(page, dadosValidos());
    await page.getByPlaceholder(campo.placeholder, { exact: true }).fill('');
    await page.getByRole('button', { name: 'Cadastrar e continuar', exact: true }).click();
    await expect(page.getByText(campo.erro, { exact: true })).toBeVisible();
    expect(envios()).toBe(0);
    await expect(page).toHaveURL('/admin/modelos/novo');
  });
}

/*
ESTE TESTE TESTA A US11.
Preenche os dados do modelo e do critério, mas não define sua rubrica.
Espera erro de critério incompleto e nenhum envio de cadastro à API.
*/
test('A05: impede cadastro sem definir rubrica', async ({ paginaAutenticada: page }) => {
  const envios = await vigiarEnviosInvalidos(page, '/api/modelos');
  await page.goto('/admin/modelos/novo', { waitUntil: 'domcontentloaded' });
  await preencherModelo(page, dadosValidos(), false);
  await page.getByRole('button', { name: 'Cadastrar e continuar', exact: true }).click();
  await expect(page.getByText(erroCriterio, { exact: true })).toBeVisible();
  expect(envios()).toBe(0);
});

/*
ESTE BLOCO TESTA A US11.
Deixa vazio, em cada cenário, um dos cinco níveis da rubrica e tenta cadastrar.
Espera erro de critério incompleto e nenhum envio de cadastro à API.
*/
for (const nivel of ['p0', 'p25', 'p50', 'p75', 'p100'] as const) {
  test(`A05: impede cadastro sem nível ${nivel.slice(1)}% da rubrica`, async ({ paginaAutenticada: page }) => {
    const envios = await vigiarEnviosInvalidos(page, '/api/modelos');
    const dados = dadosValidos();
    dados.criterios[0].rubrica[nivel] = '';
    await page.goto('/admin/modelos/novo', { waitUntil: 'domcontentloaded' });
    await preencherModelo(page, dados);
    await page.getByRole('button', { name: 'Cadastrar e continuar', exact: true }).click();
    await expect(page.getByText(erroCriterio, { exact: true })).toBeVisible();
    expect(envios()).toBe(0);
  });
}

/*
ESTE BLOCO TESTA A US11.
Tenta cadastrar modelos com soma dos pesos de 99% e 101%, em cenários separados.
Espera uma mensagem exigindo soma igual a 100% e nenhum envio de cadastro à API.
*/
for (const peso of [99, 101]) {
  test(`A05: impede cadastro com soma de pesos ${peso}%`, async ({ paginaAutenticada: page }) => {
    const envios = await vigiarEnviosInvalidos(page, '/api/modelos');
    const dados = dadosValidos();
    dados.criterios[0].pesoPadrao = peso;
    await page.goto('/admin/modelos/novo', { waitUntil: 'domcontentloaded' });
    await preencherModelo(page, dados);
    await page.getByRole('button', { name: 'Cadastrar e continuar', exact: true }).click();
    await expect(page.getByText(`A soma dos pesos dos critérios deve ser exatamente 100% (atual: ${peso}%).`, { exact: true })).toBeVisible();
    expect(envios()).toBe(0);
  });
}

/*
ESTE TESTE TESTA A US11.
Prepara um modelo ativo e tenta cadastrar outro com o mesmo código de disciplina.
Espera HTTP 409, alerta de disciplina já cadastrada e nenhum segundo modelo persistido.
*/
test('A05: rejeita outro modelo ativo da mesma disciplina', async ({ paginaAutenticada: page, usuario, request }) => {
  const existente = await criarModelo(request, usuario);
  const dados = dadosValidos();
  dados.codigoDisciplina = existente.codigoDisciplina;
  await page.goto('/admin/modelos/novo', { waitUntil: 'domcontentloaded' });
  await preencherModelo(page, dados);
  const resposta = esperarResposta(page, '/api/modelos', 'POST');
  await page.getByRole('button', { name: 'Cadastrar e continuar', exact: true }).click();
  expect((await resposta).status()).toBe(409);
  await expect(page.getByRole('alert')).toHaveText('Já existe um modelo cadastrado para esta disciplina');
  const consulta = await request.get(`${API_URL}/api/modelos`, { headers: autorizacao(usuario), params: { termo: dados.nome } });
  expect(consulta.status()).toBe(200);
  expect((await consulta.json()).totalElements).toBe(0);
});
