import { access, rm } from 'node:fs/promises';
import { request } from '@playwright/test';
import { API_URL } from './ambiente.js';
import { marcadorR2 } from './r2.js';

export default async function limparFotos(): Promise<void> {
  try {
    await access(marcadorR2());
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === 'ENOENT') return;
    throw erro;
  }
  const api = await request.newContext();
  try {
    const resposta = await api.delete(`${API_URL}/api/test-support/fotos`, { timeout: 30_000 });
    if (resposta.status() !== 204) throw new Error(`Falha ao limpar as fotos da execução e2e (HTTP ${resposta.status()})`);
    await rm(marcadorR2());
  } finally {
    await api.dispose();
  }
}
