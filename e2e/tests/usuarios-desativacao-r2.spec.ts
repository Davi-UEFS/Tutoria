import { test, expect } from '../support/fixtures.js';
import { API_URL } from '../support/ambiente.js';
import { criarFotoLocal } from '../support/cenarios-caso1.js';
import { conferirSoftDelete, desativarPeloPerfil, excluirTutorPelaInterface } from '../support/desativacao.js';
import { conferirFoto, prepararR2, statusFoto } from '../support/r2.js';
import { autorizacao, criarAdmin, criarTutor } from '../support/usuarios-caso1.js';

// URLs assinadas não devem ser gravadas em traces de falhas.
test.use({ trace: 'off' });
test.beforeAll(async () => prepararR2());

for (const fluxo of ['perfil-tutor', 'perfil-aluno', 'admin-exclui-tutor'] as const) {
  test.describe(`Foto após desativação: ${fluxo}`, () => {
    test.use({ perfil: fluxo === 'perfil-aluno' ? 'aluno' : fluxo === 'perfil-tutor' ? 'tutor' : 'admin' });

    /*
    Prepara uma foto real no bucket de teste e percorre o fluxo de desativação
    correspondente pela interface. A foto deve ser removida do R2 e sua referência
    deve ficar nula; o usuário deve continuar persistido como inativo nos três fluxos.
    */
    test('remove a foto do R2 e preserva o usuário inativo', async ({ paginaAutenticada: page, usuario, request }) => {
      test.setTimeout(60_000);
      const admin = fluxo === 'admin-exclui-tutor' ? usuario : await criarAdmin(request);
      const alvo = fluxo === 'admin-exclui-tutor' ? await criarTutor(request) : usuario;
      const foto = criarFotoLocal();
      const upload = await request.put(`${API_URL}/api/usuarios/me`, {
        headers: autorizacao(alvo), multipart: { foto },
      });
      expect(upload.status(), 'Preparação da foto real').toBe(200);
      const { fotoPerfilUrl } = await upload.json();
      await conferirFoto(request, fotoPerfilUrl, foto.buffer);

      if (fluxo === 'admin-exclui-tutor') {
        await excluirTutorPelaInterface(page, alvo);
      } else {
        await desativarPeloPerfil(page, alvo.nome);
      }
      await conferirSoftDelete(request, admin, alvo);
      expect(await statusFoto(request, fotoPerfilUrl), 'A foto da conta desativada foi removida do R2').toBe(404);
    });
  });
}
