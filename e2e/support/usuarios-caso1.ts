import { expect, type APIRequestContext } from '@playwright/test';
import { API_URL } from './ambiente.js';

export type PerfilUsuario = 'aluno' | 'tutor' | 'admin';
export type TipoUsuario = 'ALUNO' | 'TUTOR' | 'ADMIN';

export interface UsuarioTeste {
  id: string;
  nome: string;
  matricula: string | null;
  email: string;
  senha: string;
  tipo: TipoUsuario;
  token: string;
}

export interface PerfilPersistido {
  id: string;
  nome: string;
  email: string;
  matricula: string | null;
  fotoPerfilUrl: string | null;
  ativo: boolean;
}

export function autorizacao(usuario: Pick<UsuarioTeste, 'token'>): { Authorization: string } {
  return { Authorization: `Bearer ${usuario.token}` };
}

export async function criarUsuario(
  request: APIRequestContext,
  perfil: PerfilUsuario,
): Promise<UsuarioTeste> {
  const resposta = await request.post(`${API_URL}/api/test-support/${perfil}`);
  expect(resposta.status(), `Criação de ${perfil} pelo test-support`).toBe(200);
  const usuario: UsuarioTeste = await resposta.json();
  expect(usuario.tipo).toBe(perfil.toUpperCase());
  return usuario;
}

export const criarAluno = (request: APIRequestContext): Promise<UsuarioTeste> => criarUsuario(request, 'aluno');
export const criarTutor = (request: APIRequestContext): Promise<UsuarioTeste> => criarUsuario(request, 'tutor');
export const criarAdmin = (request: APIRequestContext): Promise<UsuarioTeste> => criarUsuario(request, 'admin');

export async function buscarMeuPerfil(
  request: APIRequestContext,
  usuario: Pick<UsuarioTeste, 'token'>,
): Promise<PerfilPersistido> {
  const resposta = await request.get(`${API_URL}/api/usuarios/me`, { headers: autorizacao(usuario) });
  expect(resposta.status(), 'Consulta do perfil persistido').toBe(200);
  return resposta.json();
}

