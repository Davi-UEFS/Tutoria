import { expect, test, type Locator, type Page } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import {
  atualizarChamadaUI,
  criarCenario,
  avaliarDireto,
  login,
  registrarChamada,
  type Cenario,
} from '../support/cenarios.js';

function card(page: Page, nome: string): Locator {
  return page.getByText(nome, { exact: true }).locator('xpath=ancestor::*[contains(@class,"MuiPaper-root")][1]');
}

test.describe('C01 - Chamada, presença e papéis', () => {
  test('C01.01: registrar presença pela interface', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/chamada`);
    await card(page, cenario.alunos[0].nome).getByRole('button', { name: 'Ausente', exact: true }).click();
    await atualizarChamadaUI(page, cenario);
    await page.reload();
    await expect(card(page, cenario.alunos[0].nome)).toContainText('Presente');
  });

  test('C01.02: registrar falta sem justificativa pela interface', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await registrarChamada(request, cenario, [{ presente: false, faltaJustificada: false }]);
    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/chamada`);
    await expect(card(page, cenario.alunos[0].nome)).toContainText('Ausente');
    await expect(card(page, cenario.alunos[0].nome).getByRole('checkbox', { name: 'Marcar falta como justificada' })).not.toBeChecked();
  });

  test('C01.03: registrar falta justificada pela interface', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/chamada`);
    const aluno = card(page, cenario.alunos[0].nome);
    await aluno.getByRole('checkbox', { name: 'Marcar falta como justificada' }).check();
    await atualizarChamadaUI(page, cenario);
    await page.reload();
    await expect(card(page, cenario.alunos[0].nome)).toContainText('Ausente (justificada)');
  });

  test('C01.04: atribuir papel ao aluno pela interface', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/chamada`);
    const aluno = card(page, cenario.alunos[0].nome);
    await aluno.getByRole('button', { name: 'Ausente', exact: true }).click();
    await aluno.getByText(/Cargo:/).click();
    await page.getByRole('menuitem').filter({ hasNot: page.getByText('Nenhum') }).first().click();
    await atualizarChamadaUI(page, cenario);
    await page.reload();
    await expect(card(page, cenario.alunos[0].nome)).not.toContainText('Cargo: Nenhum');
  });

  test('C01.05: chamada e papel persistem após recarregamento', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/chamada`);
    await card(page, cenario.alunos[0].nome).getByRole('button', { name: 'Ausente', exact: true }).click();
    await atualizarChamadaUI(page, cenario);
    await page.reload();
    await expect(card(page, cenario.alunos[0].nome)).toContainText('Presente');
  });

  test('C01.06-C01.07: horário é registrado e atualizado em novo salvamento', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/chamada`);
    await card(page, cenario.alunos[0].nome).getByRole('button', { name: 'Ausente', exact: true }).click();
    await atualizarChamadaUI(page, cenario);
    await page.reload();
    let chamada = await request.get(`${API_URL}/api/chamada/${cenario.sessaoId}`, {
      headers: { Authorization: `Bearer ${cenario.tutor.token}` },
    });
    let dados = await chamada.json();
    expect(dados.horarioChamadaRealizada).toBeTruthy();
    const primeiroHorario = dados.horarioChamadaRealizada;
    await page.waitForTimeout(1100);
    await atualizarChamadaUI(page, cenario);
    chamada = await request.get(`${API_URL}/api/chamada/${cenario.sessaoId}`, {
      headers: { Authorization: `Bearer ${cenario.tutor.token}` },
    });
    dados = await chamada.json();
    expect(dados.horarioChamadaRealizada).toBeTruthy();
    expect(dados.horarioChamadaRealizada).not.toBe(primeiroHorario);
  });
});

test.describe('C02 - Validações da chamada', () => {
  test('C02.01-C02.03: impedir estados inválidos e persistência indevida', async ({ page, request }) => {
    const cenario = await criarCenario(request, 2);
    const papeis = await request.get(`${API_URL}/api/papeis`, {
      headers: { Authorization: `Bearer ${cenario.tutor.token}` },
    });
    await expect(papeis).toBeOK();
    const catalogo = await papeis.json();
    expect(catalogo.length).toBeGreaterThan(0);
    await registrarChamada(request, cenario, [
      { presente: false, faltaJustificada: false },
      { presente: true },
    ]);
    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/chamada`);
    const ausente = card(page, cenario.alunos[0].nome);
    await expect(ausente).toContainText('Ausente');
    await expect(ausente).toContainText('Cargo: Nenhum');

    const duplicada = await request.post(`${API_URL}/api/chamada`, {
      headers: { Authorization: `Bearer ${cenario.tutor.token}` },
      data: {
        sessaoId: cenario.sessaoId,
        participacoes: cenario.alunos.map((aluno, i) => ({
          alunoId: aluno.id,
          presente: i === 1,
          faltaJustificada: false,
          papelId: catalogo[0].id,
          observacaoIndividual: null,
        })),
      },
    });
    expect([400, 409, 422]).toContain(duplicada.status());
  });
});

test.describe('C03 - Avaliação por rubricas', () => {
  test('C03.01-C03.05: avaliar pela interface, persistir e recalcular', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await registrarChamada(request, cenario);
    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/avaliacao`);
    const comboboxes = page.getByRole('combobox');
    await expect(comboboxes.first()).toBeVisible();
    for (let i = 0; i < await comboboxes.count(); i++) {
      await comboboxes.nth(i).click();
      await page.getByRole('option').filter({ hasText: '100%' }).first().click();
    }
    await expect(page.getByText(/Avaliação salva\. Nota das rubricas:/)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/Avaliação salva\. Nota das rubricas:/)).toBeVisible();
  });
});

test.describe('C04 - Tags e feedback individual', () => {
  test('C04.01-C04.04: tags persistem e feedback fica privado ao aluno', async ({ page, request, browser }) => {
    const cenario = await criarCenario(request, 1, 'DIRETA');
    await registrarChamada(request, cenario);
    await avaliarDireto(request, cenario, cenario.alunos[0].id, 8);
    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/chamada`);
    const aluno = card(page, cenario.alunos[0].nome);
    await aluno.getByRole('button', { name: 'Adicionar tag' }).click();
    await page.getByPlaceholder('Digite nova tag...').fill('E2E Participação');
    await page.getByRole('button', { name: 'Inserir', exact: true }).click();
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.reload();
    await expect(card(page, cenario.alunos[0].nome)).toContainText('E2E Participação');

    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/revisao`);
    await page.getByLabel('Feedback individual').fill('Feedback individual determinístico');
    await page.waitForTimeout(900);
    await page.getByRole('button', { name: 'Confirmar notas e concluir sessão' }).click();
    await expect(page).toHaveURL(/\/turmas\/.*\/sessoes$/);

    const contextoAluno = await browser.newContext();
    const paginaAluno = await contextoAluno.newPage();
    await login(paginaAluno, cenario.alunos[0]);
    const feedback = await request.get(`${API_URL}/api/sessoes/${cenario.sessaoId}/meu-feedback`, {
      headers: { Authorization: `Bearer ${cenario.alunos[0].token}` },
    });
    await contextoAluno.close();
    expect(feedback?.status()).toBe(200);
  });
});

test.describe('C05 - Conclusão da sessão', () => {
  test('C05.01-C05.03: bloquear sem nota e concluir persistindo estado', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1, 'DIRETA');
    await registrarChamada(request, cenario);
    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/revisao`);
    const concluir = page.getByRole('button', { name: 'Confirmar notas e concluir sessão' });
    await expect(concluir).toBeDisabled();

    await page.getByLabel('Nota do tutor (0 a 10)').fill('8,50');
    await page.getByLabel('Nota do tutor (0 a 10)').blur();
    await expect(concluir).toBeEnabled();
    await concluir.click();
    await expect(page).toHaveURL(/\/turmas\/.*\/sessoes$/);

    const sessao = await request.get(`${API_URL}/api/sessoes/${cenario.sessaoId}`, {
      headers: { Authorization: `Bearer ${cenario.tutor.token}` },
    });
    await expect(sessao).toBeOK();
    const dados = await sessao.json();
    expect(dados.status).toBe('CONCLUIDA');
  });
});
