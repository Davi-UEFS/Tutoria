import { expect, type Page } from '@playwright/test';
import { API_URL } from './ambiente.js';
import type { DadosModeloTeste } from './cenarios-caso1.js';

export function esperarResposta(page: Page, caminho: string, metodo: string) {
  return page.waitForResponse(resposta => {
    const url = new URL(resposta.url());
    return url.origin === API_URL && url.pathname === caminho
      && resposta.request().method() === metodo;
  });
}

// Um envio inesperado faz a asserção falhar; abortá-lo evita acionar e-mail/R2.
// Não fornece resposta simulada para fazer a validação passar.
export async function vigiarEnviosInvalidos(page: Page, caminho: string): Promise<() => number> {
  let envios = 0;
  await page.route(`${API_URL}${caminho}`, async route => {
    if (route.request().method() === 'POST') {
      envios++;
      await route.abort('blockedbyclient');
    } else {
      await route.continue();
    }
  });
  return () => envios;
}

export async function preencherModelo(page: Page, dados: DadosModeloTeste, comRubrica = true) {
  const criterio = dados.criterios[0];
  await page.getByPlaceholder('Ex: Modelo Padrão Algoritmos I', { exact: true }).fill(dados.nome);
  await page.getByPlaceholder('Ex: EXA854', { exact: true }).fill(dados.codigoDisciplina);
  await page.getByPlaceholder('Ex: Assiduidade', { exact: true }).fill(criterio.nome);
  await page.getByPlaceholder('Detalhe o objetivo avaliativo deste segmento...', { exact: true }).fill(criterio.descricao);
  await page.getByPlaceholder('0', { exact: true }).fill(String(criterio.pesoPadrao));
  if (comRubrica) {
    await page.getByRole('button', { name: /rubrica/i }).click();
    const dialogo = page.getByRole('dialog');
    const campos = dialogo.getByPlaceholder('Descrição do nível esperado...', { exact: true });
    await expect(campos).toHaveCount(5);
    for (const [indice, texto] of Object.values(criterio.rubrica).entries()) {
      await campos.nth(indice).fill(texto);
    }
    await dialogo.getByRole('button', { name: 'Salvar', exact: true }).click();
    await expect(dialogo).not.toBeVisible();
  }
}
