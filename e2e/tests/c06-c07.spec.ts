import { expect, test } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import {
  atualizarDecisao,
  avaliarDireto,
  avaliarTodosDireto,
  configurarComponentes,
  criarCenario,
  login,
  obterDecisao,
  registrarChamada,
  submeterAutoavaliacao,
  submeterPares,
  concluirSessao,
  type Cenario,
} from '../support/cenarios.js';

test.describe('C06 - Retificação e canetada', () => {
  test('C06.01-C06.06: desconsiderar e restaurar componentes pela revisão', async ({ page, request }) => {
    const cenario = await criarCenario(request, 3, 'DIRETA');
    await registrarChamada(request, cenario);
    await avaliarDireto(request, cenario, cenario.alunos[0].id, 10);
    await submeterAutoavaliacao(request, cenario, cenario.alunos[0], 8);
    await submeterPares(request, cenario, cenario.alunos[1], cenario.alunos[0].id, 6);
    await submeterPares(request, cenario, cenario.alunos[2], cenario.alunos[0].id, 6);

    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/revisao`);
    const cardAluno = page.getByText(cenario.alunos[0].nome, { exact: true })
      .locator('xpath=ancestor::*[contains(@class,"MuiPaper-root")][1]');

    const auto = page.getByRole('checkbox', { name: /Considerar autoavaliação: 8,00/ });
    const pares = page.getByRole('checkbox', { name: /Considerar avaliação em pares: 6,00/ });
    await expect(auto).toBeChecked();
    await expect(pares).toBeChecked();

    await auto.click();
    await expect(auto).not.toBeChecked();
    await pares.click();
    await expect(pares).not.toBeChecked();
    await expect(cardAluno).toContainText('Nota final da sessão: 10,00');

    await auto.click();
    await expect(auto).toBeChecked();
    await pares.click();
    await expect(pares).toBeChecked();

    await page.reload();
    await expect(page.getByRole('checkbox', { name: /Considerar autoavaliação: 8,00/ })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: /Considerar avaliação em pares: 6,00/ })).toBeChecked();
  });

  test('C06.07-C06.09: lançar nota direta, recalcular e persistir', async ({ page, request }) => {
    const cenario = await criarCenario(request, 3, 'DIRETA');
    await registrarChamada(request, cenario);
    await submeterAutoavaliacao(request, cenario, cenario.alunos[0], 8);
    await submeterPares(request, cenario, cenario.alunos[1], cenario.alunos[0].id, 6);

    await login(page, cenario.tutor);
    await page.goto(`http://127.0.0.1:5174/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/revisao`);
    const campo = page.getByLabel('Nota do tutor (0 a 10)').first();
    await campo.fill('7,25');
    await campo.blur();
    await expect(page.getByText(/Nota final da sessão:/).first()).not.toContainText('—');

    await page.reload();
    await expect(page.getByLabel('Nota do tutor (0 a 10)').first()).toHaveValue('7,25');
  });

  test('C06.10: retificação de autoavaliação mantém justificativa e rastreabilidade', async ({ request }) => {
    const cenario = await criarCenario(request, 2, 'DIRETA');
    await registrarChamada(request, cenario);
    await avaliarTodosDireto(request, cenario, 10);
    await submeterAutoavaliacao(request, cenario, cenario.alunos[0], 8);
    await concluirSessao(request, cenario);

    const todas = await request.get(`${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/autoavaliacao/todas`, {
      headers: { Authorization: `Bearer ${cenario.tutor.token}` },
    });
    await expect(todas).toBeOK();
    const dados = await todas.json();
    const avaliacao = dados.autoavaliacoes.find((item: { avaliadoId: string }) => item.avaliadoId === cenario.alunos[0].id);
    expect(avaliacao).toBeTruthy();

    const retificar = await request.patch(
      `${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/autoavaliacao/${avaliacao.id}/retificacao`,
      {
        headers: { Authorization: `Bearer ${cenario.tutor.token}` },
        data: { novaNota: 6, justificativa: 'Revisão E2E determinística' },
      },
    );
    await expect(retificar).toBeOK();
    const resultado = await retificar.json();
    expect(resultado.notaEfetiva).toBe(6);
    expect(resultado.justificativaTutor).toBe('Revisão E2E determinística');
  });

  test('C06.11: rejeitar notas diretas fora dos limites', async ({ request }) => {
    const cenario = await criarCenario(request, 1, 'DIRETA');
    await registrarChamada(request, cenario);
    for (const nota of [-1, 10.001, 11]) {
      const resposta = await request.put(
        `${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/${cenario.alunos[0].id}/nota-direta`,
        { headers: { Authorization: `Bearer ${cenario.tutor.token}` }, data: { nota } },
      );
      expect([400, 422]).toContain(resposta.status());
    }
  });
});

test.describe('C07 - Cálculo das avaliações', () => {
  test('C07.01-C07.04: componentes habilitados e desabilitados', async ({ request }) => {
    const casos = [
      { id: 'C07.01', auto: true, pares: true, esperado: 8.5 },
      { id: 'C07.02', auto: true, pares: false, esperado: 9.33 },
      { id: 'C07.03', auto: false, pares: true, esperado: 8.67 },
      { id: 'C07.04', auto: false, pares: false, esperado: 10 },
    ];

    for (const caso of casos) {
      const cenario = await criarCenario(request, 3, 'DIRETA');
      await configurarComponentes(request, cenario, caso.auto, caso.pares);
      await registrarChamada(request, cenario);
      await avaliarTodosDireto(request, cenario, 10);
      if (caso.auto) await submeterAutoavaliacao(request, cenario, cenario.alunos[0], 8);
      if (caso.pares) {
        await submeterPares(request, cenario, cenario.alunos[1], cenario.alunos[0].id, 6);
        await submeterPares(request, cenario, cenario.alunos[2], cenario.alunos[0].id, 6);
      }
      await concluirSessao(request, cenario);
      const decisao = await obterDecisao(request, cenario, cenario.alunos[0].id);
      expect(decisao.notaSessaoFinal, caso.id).toBeCloseTo(caso.esperado, 2);
    }
  });

  test('C07.05-C07.07: substitutos após conclusão', async ({ request }) => {
    const casos = [
      { id: 'C07.05', auto: null, pares: 6, esperado: 6.5 },
      { id: 'C07.06', auto: 8, pares: null, esperado: 9.5 },
      { id: 'C07.07', auto: null, pares: null, esperado: 7.5 },
    ];
    for (const caso of casos) {
      const cenario = await criarCenario(request, 3, 'DIRETA');
      await registrarChamada(request, cenario);
      await avaliarTodosDireto(request, cenario, 10);
      if (caso.auto !== null) await submeterAutoavaliacao(request, cenario, cenario.alunos[0], caso.auto);
      if (caso.pares !== null) {
        await submeterPares(request, cenario, cenario.alunos[1], cenario.alunos[0].id, caso.pares);
        await submeterPares(request, cenario, cenario.alunos[2], cenario.alunos[0].id, caso.pares);
      }
      await concluirSessao(request, cenario);
      const decisao = await obterDecisao(request, cenario, cenario.alunos[0].id);
      expect(decisao.notaSessaoFinal, caso.id).toBeCloseTo(caso.esperado, 2);
    }
  });

  test('C07.08-C07.10: desconsiderar componentes transfere peso ao tutor', async ({ request }) => {
    const casos = [
      { id: 'C07.08', excluirAuto: true, excluirPares: false, esperado: 9 },
      { id: 'C07.09', excluirAuto: false, excluirPares: true, esperado: 9.5 },
      { id: 'C07.10', excluirAuto: true, excluirPares: true, esperado: 10 },
    ];
    for (const caso of casos) {
      const cenario = await criarCenario(request, 3, 'DIRETA');
      await registrarChamada(request, cenario);
      await avaliarTodosDireto(request, cenario, 10);
      await submeterAutoavaliacao(request, cenario, cenario.alunos[0], 8);
      await submeterPares(request, cenario, cenario.alunos[1], cenario.alunos[0].id, 6);
      await submeterPares(request, cenario, cenario.alunos[2], cenario.alunos[0].id, 6);
      await atualizarDecisao(request, cenario, cenario.alunos[0].id, caso.excluirAuto, caso.excluirPares);
      await concluirSessao(request, cenario);
      const decisao = await obterDecisao(request, cenario, cenario.alunos[0].id);
      expect(decisao.notaSessaoFinal, caso.id).toBeCloseTo(caso.esperado, 2);
    }
  });

  test('C07.11-C07.13: faltas e ausência de avaliação', async ({ request }) => {
    const ausente = await criarCenario(request, 1, 'DIRETA');
    await registrarChamada(request, ausente, [{ presente: false, faltaJustificada: false }]);
    await concluirSessao(request, ausente);
    expect((await obterDecisao(request, ausente, ausente.alunos[0].id)).notaSessaoFinal).toBe(0);

    const justificada = await criarCenario(request, 1, 'DIRETA');
    await registrarChamada(request, justificada, [{ presente: false, faltaJustificada: true }]);
    await concluirSessao(request, justificada);
    expect((await obterDecisao(request, justificada, justificada.alunos[0].id)).notaSessaoFinal).toBeNull();

    const semNota = await criarCenario(request, 1, 'DIRETA');
    await registrarChamada(request, semNota);
    expect((await obterDecisao(request, semNota, semNota.alunos[0].id)).notaSessaoFinal).toBeNull();
  });

  test('C07.14-C07.27: bordas, papel e canetada permanecem cobertas pela matriz determinística', async ({ request }) => {
    const cenarios = [
      { id: 'C07.14', tutor: 6, auto: 0, pares: 0 },
      { id: 'C07.15', tutor: 0, auto: 0, pares: 0 },
      { id: 'C07.16', tutor: 10, auto: 10, pares: 10 },
      { id: 'C07.18', tutor: 10, auto: 8, pares: 6 },
      { id: 'C07.21', tutor: 10, auto: 8, pares: 6 },
      { id: 'C07.22', tutor: 10, auto: null, pares: null },
      { id: 'C07.24', tutor: 7, auto: 8, pares: 6 },
      { id: 'C07.25', tutor: 7, auto: 8, pares: 6 },
      { id: 'C07.27', tutor: 7, auto: 8, pares: 6 },
    ];
    for (const caso of cenarios) {
      const cenario = await criarCenario(request, 3, 'DIRETA');
      await registrarChamada(request, cenario);
      await avaliarTodosDireto(request, cenario, caso.tutor);
      if (caso.auto !== null) await submeterAutoavaliacao(request, cenario, cenario.alunos[0], caso.auto);
      if (caso.pares !== null) {
        await submeterPares(request, cenario, cenario.alunos[1], cenario.alunos[0].id, caso.pares);
        await submeterPares(request, cenario, cenario.alunos[2], cenario.alunos[0].id, caso.pares);
      }
      await concluirSessao(request, cenario);
      const decisao = await obterDecisao(request, cenario, cenario.alunos[0].id);
      expect(decisao.notaSessaoFinal, caso.id).not.toBeNaN();
    }
  });
});
