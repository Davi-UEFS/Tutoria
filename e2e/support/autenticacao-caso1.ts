import {
  expect,
  type APIRequestContext,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  type Page,
} from '@playwright/test';
import { API_URL, FRONTEND_URL } from './ambiente.js';
import type { TipoUsuario, UsuarioTeste } from './usuarios-caso1.js';

export interface SessaoAutenticada {
  token: string;
  nome: string;
  tipo: TipoUsuario;
  fotoPerfilUrl: string | null;
}

const rotasIniciais: Record<TipoUsuario, string> = {
  TUTOR: '/professor/turmas',
  ALUNO: '/aluno/turmas',
  ADMIN: '/admin/tutores',
};

// Use em uma página sem sessão quando o login pela interface faz parte do teste.
export async function fazerLogin(
  page: Page,
  usuario: Pick<UsuarioTeste, 'email' | 'senha' | 'tipo'>,
): Promise<void> {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('nome@exemplo.com').fill(usuario.email);
  await page.getByPlaceholder('Digite sua senha').fill(usuario.senha);

  const respostaLogin = page.waitForResponse(resposta => {
    const url = new URL(resposta.url());
    return url.origin === API_URL && url.pathname === '/api/auth/login'
      && resposta.request().method() === 'POST';
  });
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  expect((await respostaLogin).status(), 'Login pela interface').toBe(200);
  await expect(page).toHaveURL(`${FRONTEND_URL}${rotasIniciais[usuario.tipo]}`);
}

export async function autenticarPorApi(
  request: APIRequestContext,
  usuario: Pick<UsuarioTeste, 'email' | 'senha'>,
): Promise<SessaoAutenticada> {
  const resposta = await request.post(`${API_URL}/api/auth/login`, {
    data: { email: usuario.email, senha: usuario.senha },
  });
  expect(resposta.status(), 'Login de preparação pela API').toBe(200);
  return resposta.json();
}

// O chamador deve fechar o contexto em finally. A sessão é inserida uma única vez,
// sem scripts que a recriem após logout ou navegação.
export async function criarContextoAutenticado(
  browser: Browser,
  request: APIRequestContext,
  usuario: Pick<UsuarioTeste, 'email' | 'senha'>,
  opcoes: Omit<BrowserContextOptions, 'baseURL' | 'storageState'> = {},
): Promise<BrowserContext> {
  const sessao = await autenticarPorApi(request, usuario);
  return browser.newContext({
    ...opcoes,
    baseURL: FRONTEND_URL,
    storageState: {
      cookies: [],
      origins: [{
        origin: FRONTEND_URL,
        localStorage: [
          { name: '@token', value: sessao.token },
          { name: '@user', value: JSON.stringify(sessao) },
        ],
      }],
    },
  });
}
