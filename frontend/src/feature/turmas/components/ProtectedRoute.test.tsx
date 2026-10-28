import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '../../../shared/components/ProtectedRoute';

// Mock do componente UnauthorizedPage para isolar o teste
vi.mock('../../../shared/pages/UnauthorizedPage', () => ({
  UnauthorizedPage: () => (
    <div data-testid="unauthorized-page">Acesso Não Autorizado</div>
  ),
}));

// Gera um JWT simulado com data de expiração.
function criarToken(expiracao: number = Math.floor(Date.now() / 1000) + 3600) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({ exp: expiracao }))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${header}.${payload}.assinatura-falsa`;
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  function renderRotas(allowedRoles: Array<'tutor' | 'aluno' | 'admin'>) {
    return render(
      <MemoryRouter initialEntries={['/rota-protegida']}>
        <Routes>
          <Route
            path="/login"
            element={<div data-testid="pagina-login">Página de Login</div>}
          />

          <Route
            element={<ProtectedRoute allowedRoles={allowedRoles} />}
          >
            <Route
              path="/rota-protegida"
              element={
                <div data-testid="conteudo-protegido">
                  Conteúdo Protegido
                </div>
              }
            />
          </Route>
        </Routes>
      </MemoryRouter>
    );
  }

  it('redireciona para /login se não houver token ou utilizador', () => {
    renderRotas(['tutor']);

    expect(screen.getByTestId('pagina-login')).toBeInTheDocument();
    expect(screen.queryByTestId('conteudo-protegido')).not.toBeInTheDocument();
  });

  it('redireciona para /login se o token estiver expirado', () => {
    const tokenExpirado = criarToken(Math.floor(Date.now() / 1000) - 3600);

    localStorage.setItem('@token', tokenExpirado);
    localStorage.setItem('@user', JSON.stringify({ tipo: 'TUTOR' }));

    renderRotas(['tutor']);

    expect(screen.getByTestId('pagina-login')).toBeInTheDocument();
    expect(screen.queryByTestId('conteudo-protegido')).not.toBeInTheDocument();
    expect(localStorage.getItem('@token')).toBeNull();
    expect(localStorage.getItem('@user')).toBeNull();
  });

  it('redireciona para /login se o token estiver malformado', () => {
    localStorage.setItem('@token', 'fake-jwt-token');
    localStorage.setItem('@user', JSON.stringify({ tipo: 'TUTOR' }));

    renderRotas(['tutor']);

    expect(screen.getByTestId('pagina-login')).toBeInTheDocument();
    expect(screen.queryByTestId('conteudo-protegido')).not.toBeInTheDocument();
  });

  it('redireciona para /login se os dados do utilizador forem inválidos', () => {
    localStorage.setItem('@token', criarToken());
    localStorage.setItem('@user', '{json-invalido');

    renderRotas(['tutor']);

    expect(screen.getByTestId('pagina-login')).toBeInTheDocument();
    expect(screen.queryByTestId('conteudo-protegido')).not.toBeInTheDocument();
    expect(localStorage.getItem('@token')).toBeNull();
  });

  it('renderiza UnauthorizedPage se o utilizador não tiver a permissão exigida', () => {
    localStorage.setItem('@token', criarToken());
    localStorage.setItem('@user', JSON.stringify({ tipo: 'ALUNO' }));

    renderRotas(['tutor']);

    expect(screen.getByTestId('unauthorized-page')).toBeInTheDocument();
    expect(screen.queryByTestId('conteudo-protegido')).not.toBeInTheDocument();
    expect(screen.queryByTestId('pagina-login')).not.toBeInTheDocument();
  });

  it('permite o acesso se o utilizador for PROFESSOR, normalizado para tutor', () => {
    localStorage.setItem('@token', criarToken());
    localStorage.setItem('@user', JSON.stringify({ tipo: 'PROFESSOR' }));

    renderRotas(['tutor']);

    expect(screen.getByTestId('conteudo-protegido')).toBeInTheDocument();
    expect(screen.queryByTestId('unauthorized-page')).not.toBeInTheDocument();
  });

  it('permite o acesso se o utilizador for ALUNO e a rota permitir alunos', () => {
    localStorage.setItem('@token', criarToken());
    localStorage.setItem('@user', JSON.stringify({ tipo: 'ESTUDANTE' }));

    renderRotas(['aluno']);

    expect(screen.getByTestId('conteudo-protegido')).toBeInTheDocument();
  });

  it('permite o acesso se o utilizador for ADMIN', () => {
    localStorage.setItem('@token', criarToken());
    localStorage.setItem('@user', JSON.stringify({ tipo: 'ADMIN' }));

    renderRotas(['admin']);

    expect(screen.getByTestId('conteudo-protegido')).toBeInTheDocument();
  });
});