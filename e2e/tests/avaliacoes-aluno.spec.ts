import { expect, test, type Locator, type Page } from '@playwright/test';
import { configurarComponentes, criarCenario, login, registrarChamada } from '../support/cenarios.js';
import { liberarAvaliacoes } from '../support/avaliacoes.js';

async function reabrirAvaliacao(page: Page, turmaId: string) {
  await page.getByRole('button', { name: 'Fazer avaliações', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/aluno/turmas/${turmaId}/sessoes/[^/]+/avaliar$`));
}

async function enviarAvaliacao(page: Page, botao: string, confirmacao: string) {
  await page.getByRole('button', { name: botao, exact: true }).click();
  await expect(page).toHaveURL(/\/aluno\/turmas\/[^/]+\/sessoes$/);
  await expect(page.getByText(confirmacao, { exact: false })).toBeVisible();
}

async function enviarEditarEConferir(
  page: Page,
  turmaId: string,
  nota: Locator,
  textoEditado: string,
  botaoEnviar: string,
  botaoEditar: string,
  confirmacao: string,
) {
  const justificativa = page.getByRole('textbox', { name: 'Justificativa (opcional)' });
  await expect(justificativa).toHaveValue('');
  await nota.press('End');
  await enviarAvaliacao(page, botaoEnviar, confirmacao);

  await reabrirAvaliacao(page, turmaId);
  await expect(nota).toHaveValue('10');
  await expect(justificativa).toHaveValue('');

  await page.getByRole('button', { name: botaoEditar, exact: true }).click();
  await nota.press('ArrowLeft');
  await justificativa.fill(textoEditado);
  await enviarAvaliacao(page, 'Salvar alterações', confirmacao);

  await reabrirAvaliacao(page, turmaId);
  await expect(nota).toHaveValue('9.9');
  await expect(justificativa).toHaveValue(textoEditado);
}

test.describe('D02 - Avaliações do aluno', () => {
  test('envia e edita a autoavaliação', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await configurarComponentes(request, cenario, true, false, cenario.modeloAvaliacao);
    await registrarChamada(request, cenario);
    await liberarAvaliacoes(request, cenario.tutor.token, cenario.sessaoId, true, false);
    const [aluno] = cenario.alunos;

    await login(page, aluno);
    await page.goto(`/aluno/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/avaliar`);
    await expect(page.getByText('Sua autoavaliação', { exact: true })).toBeVisible();

    const nota = page.getByRole('slider', { name: `Nota de ${aluno.nome}`, exact: true });
    await enviarEditarEConferir(
      page,
      cenario.turmaId,
      nota,
      'Revisei minha participação na discussão.',
      'Enviar autoavaliação',
      'Editar autoavaliação',
      'Autoavaliação enviada.',
    );
  });

  test('envia e edita a avaliação do colega sem se avaliar como par', async ({ page, request }) => {
    const cenario = await criarCenario(request, 2);
    await configurarComponentes(request, cenario, false, true, cenario.modeloAvaliacao);
    await registrarChamada(request, cenario);
    await liberarAvaliacoes(request, cenario.tutor.token, cenario.sessaoId, false, true);
    const [aluno, colega] = cenario.alunos;

    await login(page, aluno);
    await page.goto(`/aluno/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/avaliar`);
    await expect(page.getByText('Avaliação de pares', { exact: true })).toBeVisible();

    const nota = page.getByRole('slider', { name: `Nota de ${colega.nome}`, exact: true });
    await expect(nota).toBeVisible();
    await expect(page.getByRole('slider', { name: `Nota de ${aluno.nome}`, exact: true })).toHaveCount(0);
    await expect(page.getByRole('slider')).toHaveCount(1);
    const justificativa = page.getByRole('textbox', { name: 'Justificativa (opcional)' });
    await expect(justificativa).toHaveCount(0);
    await nota.press('End');
    await enviarAvaliacao(page, 'Enviar avaliação por pares', 'Avaliação por pares enviada.');

    await reabrirAvaliacao(page, cenario.turmaId);
    await expect(nota).toHaveValue('10');
    await expect(justificativa).toHaveCount(0);

    await page.getByRole('button', { name: 'Editar avaliação por pares', exact: true }).click();
    await expect(justificativa).toHaveCount(0);
    await nota.press('ArrowLeft');
    await enviarAvaliacao(page, 'Salvar alterações', 'Avaliação por pares enviada.');

    await reabrirAvaliacao(page, cenario.turmaId);
    await expect(nota).toHaveValue('9.9');
    await expect(justificativa).toHaveCount(0);
  });
});
