import { expect, test, type Locator, type Page } from '@playwright/test';
import { configurarComponentes, criarCenario, login, registrarChamada } from '../support/cenarios.js';

async function enviarAvaliacao(page: Page) {
  await page.getByRole('button', { name: 'Enviar avaliação', exact: true }).click();
  await expect(page.getByText('Avaliação enviada com sucesso.', { exact: true })).toBeVisible();
}

async function enviarEditarEConferir(page: Page, nota: Locator, textoEditado: string) {
  const justificativa = page.getByRole('textbox', { name: 'Justificativa (opcional)' });
  await expect(justificativa).toHaveValue('');
  await nota.press('End');
  await enviarAvaliacao(page);

  await page.reload();
  await expect(nota).toHaveValue('10');
  await expect(justificativa).toHaveValue('');

  await nota.press('ArrowLeft');
  await justificativa.fill(textoEditado);
  await enviarAvaliacao(page);

  await page.reload();
  await expect(nota).toHaveValue('9.9');
  await expect(justificativa).toHaveValue(textoEditado);
}

test.describe('D02 - Avaliações do aluno', () => {
  test('envia e edita a autoavaliação', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await configurarComponentes(request, cenario, true, false, cenario.modeloAvaliacao);
    await registrarChamada(request, cenario);
    const [aluno] = cenario.alunos;

    await login(page, aluno);
    await page.goto(`/aluno/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/avaliar`);
    await expect(page.getByText('Sua autoavaliação', { exact: true })).toBeVisible();

    const nota = page.getByRole('slider', { name: `Nota de ${aluno.nome}`, exact: true });
    await enviarEditarEConferir(page, nota, 'Revisei minha participação na discussão.');
  });

  test('envia e edita a avaliação do colega sem se avaliar como par', async ({ page, request }) => {
    const cenario = await criarCenario(request, 2);
    await configurarComponentes(request, cenario, false, true, cenario.modeloAvaliacao);
    await registrarChamada(request, cenario);
    const [aluno, colega] = cenario.alunos;

    await login(page, aluno);
    await page.goto(`/aluno/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/avaliar`);
    await expect(page.getByText('Avaliação de pares', { exact: true })).toBeVisible();

    const nota = page.getByRole('slider', { name: `Nota de ${colega.nome}`, exact: true });
    await expect(nota).toBeVisible();
    await expect(page.getByRole('slider', { name: `Nota de ${aluno.nome}`, exact: true })).toHaveCount(0);
    await expect(page.getByRole('slider')).toHaveCount(1);
    await enviarEditarEConferir(page, nota, 'O colega trouxe uma referência para o grupo.');
  });
});
