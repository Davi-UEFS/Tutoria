import { test as base, expect, type Page } from '@playwright/test';
import { criarContextoAutenticado } from './autenticacao-caso1.js';
import { criarUsuario, type PerfilUsuario, type UsuarioTeste } from './usuarios-caso1.js';

export const test = base.extend<{
  perfil: PerfilUsuario;
  usuario: UsuarioTeste;
  paginaAutenticada: Page;
}>({
  perfil: ['admin', { option: true }],
  usuario: async ({ request, perfil }, use) => {
    await use(await criarUsuario(request, perfil));
  },
  paginaAutenticada: async ({ browser, request, usuario }, use) => {
    const contexto = await criarContextoAutenticado(browser, request, usuario);
    try {
      await use(await contexto.newPage());
    } finally {
      await contexto.close();
    }
  },
});

export { expect };
