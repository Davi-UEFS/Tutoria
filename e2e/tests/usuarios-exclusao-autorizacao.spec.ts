import { test, expect } from '../support/fixtures.js';
import { API_URL } from '../support/ambiente.js';
import { autorizacao, buscarMeuPerfil, criarUsuario } from '../support/usuarios-caso1.js';

test.describe('Limites de exclusão pelo administrador', () => {
  test.use({ perfil: 'admin' });

  test('não oferece o Perfil com desativação para admin', async ({ paginaAutenticada: page }) => {
    await page.goto('/perfil', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Acesso Não Autorizado', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Desativar minha conta', exact: true })).toHaveCount(0);
  });
});

for (const perfil of ['tutor', 'aluno'] as const) {
  test.describe(`Limites de exclusão pelo ${perfil}`, () => {
    test.use({ perfil });
    /* A desativação própria no Perfil não concede poder de excluir outra conta. */
    test('não exclui outro usuário por ID', async ({ request, usuario }) => {
      const alvo = await criarUsuario(request, perfil);
      const antes = await buscarMeuPerfil(request, alvo);
      const resposta = await request.delete(`${API_URL}/api/usuarios/${alvo.id}`, { headers: autorizacao(usuario) });
      expect(resposta.status()).toBe(403);
      expect(await buscarMeuPerfil(request, alvo)).toEqual(antes);
    });
  });
}
