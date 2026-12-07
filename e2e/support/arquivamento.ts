import {
  expect,
  type Page,
  type APIRequestContext,
} from '@playwright/test';

import { API_URL } from './ambiente.js';

export async function arquivarTurmaPelaInterface(
    page: Page,
    turmaId: string,
    nomeTurma: string,
) {
  await page.goto(`/turmas/${turmaId}`);

  await page.getByRole('button', {
    name: 'Configurações',
    exact: true,
  }).click();

  const configuracoes = page.getByRole('dialog', {
    name: 'Configurações da turma',
  });

  await configuracoes.getByRole('button', {
    name: 'Arquivar',
    exact: true,
  }).click();

  const confirmacao = page.getByRole('dialog', {
    name: 'Arquivar turma?',
    exact: true,
  });

  await expect(confirmacao).toBeVisible();
  const confirmarArquivamento = confirmacao.getByRole('button', {
    name: 'Arquivar turma',
    exact: true,
  });
  await expect(confirmarArquivamento).toBeDisabled();
  await confirmacao.getByRole('textbox', { name: 'Nome da turma' }).fill(nomeTurma);
  await expect(confirmarArquivamento).toBeEnabled();

  const [resposta] = await Promise.all([
    page.waitForResponse(
        response =>
            response.url() === `${API_URL}/api/turmas/${turmaId}` &&
            response.request().method() === 'DELETE'
    ),
    confirmarArquivamento.click(),
  ]);

  expect(resposta.status()).toBe(204);

  await expect(page).toHaveURL('/professor/turmas');
}

export async function verificarTurmaArquivada(
    request: APIRequestContext,
    tokenTutor: string,
    turmaId: string
) {
  const headers = {
    Authorization: `Bearer ${tokenTutor}`,
  };

  // Não deve aparecer na listagem ativa.
  const respostaAtivas = await request.get(
      `${API_URL}/api/turmas/minhas-turmas`,
      {
        headers,
        params: {
          incluirInativas: false,
          size: 100,
        },
      }
  );

  await expect(respostaAtivas).toBeOK();

  const ativas = await respostaAtivas.json();

  expect(ativas.content).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: turmaId }),
      ])
  );

  // Deve continuar existindo na listagem com inativas.
  const respostaTodas = await request.get(
      `${API_URL}/api/turmas/minhas-turmas`,
      {
        headers,
        params: {
          incluirInativas: true,
          size: 100,
        },
      }
  );

  await expect(respostaTodas).toBeOK();

  const todas = await respostaTodas.json();

  expect(todas.content).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: turmaId,
          ativa: false,
        }),
      ])
  );
}

export async function verificarTurmaInativaNaInterface(
    page: Page,
    nomeTurma: string
) {
  await expect(
      page.getByRole('heading', {
        name: nomeTurma,
        exact: true,
      })
  ).toBeVisible();

  await expect(
      page.getByText('Inativa', { exact: true })
  ).toBeVisible();

  await expect(
      page.getByRole('heading', {
        name: '00',
        exact: true,
      })
  ).toBeVisible();
}

// Arquiva um problema pela interface, sem excluir fisicamente os dados.
export async function arquivarProblemaPelaInterface(page: Page, titulo: string, id: string) {
  const card = page.getByText(titulo, { exact: true }).locator(
      'xpath=ancestor::div[.//button[@aria-label="Abrir ações"]][1]'
  );
  await card.getByRole('button', { name: 'Abrir ações', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Excluir problema', exact: true }).click();
  const modal = page.getByRole('dialog', { name: 'Confirmar exclusão' });
  const [resposta] = await Promise.all([
    page.waitForResponse(r => r.url() === `${API_URL}/api/problemas/${id}` && r.request().method() === 'DELETE'),
    modal.getByRole('button', { name: 'Excluir', exact: true }).click(),
  ]);
  expect(resposta.status()).toBe(204);
  await page.getByRole('dialog', { name: 'Problema excluído' }).getByRole('button', { name: 'OK', exact: true }).click();
}

export async function arquivarSessaoPelaInterface(page: Page, titulo: string, id: string) {
  const card = page.getByText(titulo, { exact: true }).locator(
      'xpath=ancestor::div[.//button[@aria-label="Abrir ações"]][1]'
  );
  await card.getByRole('button', { name: 'Abrir ações', exact: true }).click();
  await page.getByRole('menuitem', { name: /excluir|arquivar/i }).click();
  const modal = page.getByRole('dialog', { name: 'Arquivar sessão' });
  const [resposta] = await Promise.all([
    page.waitForResponse(r => r.url() === `${API_URL}/api/sessoes/${id}/arquivar` && r.request().method() === 'PATCH'),
    modal.getByRole('button', { name: 'Arquivar', exact: true }).click(),
  ]);
  expect(resposta.status()).toBe(204);
  const sucesso = page.getByRole('dialog', { name: 'Sucesso' });
  await expect(sucesso.getByText('Sessão arquivada com sucesso.')).toBeVisible();
  await sucesso.getByRole('button', { name: 'OK', exact: true }).click();
}
