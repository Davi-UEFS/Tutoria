import { test, expect, devices } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import { fazerLogin } from '../support/autenticacao-caso1.js';
import { criarUsuario, type PerfilUsuario } from '../support/usuarios-caso1.js';

const rotas = { tutor: '/professor/turmas', aluno: '/aluno/turmas', admin: '/admin/tutores' };

/*
ESTE BLOCO TESTA A US06.
Entra com uma conta exclusiva do perfil, recarrega a página e consulta sua identidade.
A sessão deve persistir ao recarregar. Após sair pelo menu, o token deve ser removido,
e tanto Voltar quanto abrir diretamente a área protegida devem exigir novo login.
*/
function casoSessao(perfil: PerfilUsuario) {
  test(`A01: ${perfil} entra, recarrega, sai e perde acesso protegido`, async ({ page, request }) => {
    test.setTimeout(45_000);
    if (perfil !== 'admin') {
      // O tutorial abre após o primeiro acesso e pode surgir durante o clique
      // no avatar ou em Sair. Feche-o pela UI quando ele interceptar a interação.
      await page.addLocatorHandler(
        page.getByRole('button', { name: 'Fechar tutorial', exact: true }),
        async fechar => { await fechar.click(); },
      );
    }
    const usuario = await criarUsuario(request, perfil);
    await fazerLogin(page, usuario);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(rotas[perfil]);
    const identidade = await page.evaluate(async api => {
      const resposta = await fetch(`${api}/api/usuarios/me`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('@token')}` },
      });
      return { status: resposta.status, id: (await resposta.json()).id };
    }, API_URL);
    expect(identidade).toEqual({ status: 200, id: usuario.id });

    if (perfil === 'admin') {
      await page.getByRole('button', { name: 'Abrir menu de navegação', exact: true }).click();
    } else {
      // O avatar sem foto que abre o menu não tem nome acessível na UI atual.
      await page.locator('header .MuiAvatar-root').click();
    }
    await page.getByRole('button', { name: perfil === 'admin' ? 'Sair da conta' : 'Sair', exact: true }).click();
    await expect(page).toHaveURL('/login');
    expect(await page.evaluate(() => [localStorage.getItem('@token'), localStorage.getItem('@user')])).toEqual([null, null]);
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL('/login');
    await page.goto(rotas[perfil], { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL('/login');
    await expect(page.getByPlaceholder('nome@exemplo.com')).toBeVisible();
  });
}

for (const perfil of ['tutor', 'aluno', 'admin'] as const) casoSessao(perfil);

/*
ESTE BLOCO TESTA A US06 EM DISPOSITIVO MÓVEL.
Repete o cenário de sessão para tutor e aluno com a configuração do Pixel 7.
Espera que login, recarregamento, logout e proteção das rotas funcionem nessa tela.
*/
test.describe('A01: viewport móvel', () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7'];
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });
  for (const perfil of ['tutor', 'aluno'] as const) casoSessao(perfil);
});
