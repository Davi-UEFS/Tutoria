import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, type APIRequestContext, type Page } from '@playwright/test';

export function marcadorR2(): string {
  return fileURLToPath(new URL(`../.logs/r2-${process.env.E2E_RUN_ID}.flag`, import.meta.url));
}

export async function prepararR2(): Promise<void> {
  const nomes = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'BUCKET_NAME_TEST'];
  const faltantes = nomes.filter(nome => !process.env[nome]?.trim() || process.env[nome] === 'fake');
  if (faltantes.length) throw new Error(`Defina no ambiente, em e2e/.env ou nos secrets do CI: ${faltantes.join(', ')}`);
  if (!process.env.E2E_RUN_ID) throw new Error('Execute os testes pelo runner: npm test --prefix e2e');
  await writeFile(marcadorR2(), '');
}

export async function conferirFoto(request: APIRequestContext, url: string, bytes: Buffer): Promise<void> {
  const endereco = new URL(url);
  expect(endereco.protocol).toBe('https:');
  expect(endereco.pathname.includes(`/e2e/${process.env.E2E_RUN_ID}/`)).toBe(true);
  const resposta = await buscarFoto(request, url);
  expect(resposta.status(), 'Leitura do objeto real no R2').toBe(200);
  const hash = (conteudo: Buffer) => createHash('sha256').update(conteudo).digest('hex');
  expect(hash(await resposta.body())).toBe(hash(bytes));
}

async function buscarFoto(request: APIRequestContext, url: string) {
  try {
    return await request.get(url, { timeout: 20_000 });
  } catch {
    // Não inclui a URL assinada (credencial temporária) no relatório de erro.
    throw new Error('Não foi possível consultar o objeto de teste no R2');
  }
}

export async function statusFoto(request: APIRequestContext, url: string): Promise<number> {
  return (await buscarFoto(request, url)).status();
}

export async function conferirImagemNaTela(page: Page): Promise<void> {
  const imagem = page.locator('img[src*=".r2.cloudflarestorage.com"]').first();
  await expect(imagem).toBeVisible();
  await expect.poll(() => imagem.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
}
