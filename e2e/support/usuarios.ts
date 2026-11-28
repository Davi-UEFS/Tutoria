import { expect, type APIRequestContext } from '@playwright/test';
import { API_URL } from './ambiente.js';

export interface UsuarioTeste {
  nome: string;
  email: string;
  senha: string;
  token: string;
}

export type PerfilTeste = 'tutor' | 'aluno';

export async function criarUsuario(
    request: APIRequestContext,
    tipo: PerfilTeste
): Promise<UsuarioTeste> {

  const criacao = await request.post(
      `${API_URL}/api/test-support/${tipo}`
  );

  await expect(criacao).toBeOK();

  const usuario = await criacao.json();

  // Consulta o perfil para obter o email persistido,
  // pois o DTO do test-support inverte email e matrícula.
  const perfil = await request.get(
      `${API_URL}/api/usuarios/me`,
      {
        headers: {
          Authorization: `Bearer ${usuario.token}`,
        },
      }
  );

  await expect(perfil).toBeOK();

  const { email, nome } = await perfil.json();

  return {
    nome,
    email,
    senha: usuario.senha,
    token: usuario.token,
  };
}