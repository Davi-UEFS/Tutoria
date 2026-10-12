import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

// Mock do componente UnauthorizedPage para isolar o teste
vi.mock('../pages/UnauthorizedPage', () => ({
  UnauthorizedPage: () => <div data-testid="unauthorized-page">Acesso Não Autorizado</div>
}));

describe('ProtectedRoute', () => {
  beforeEach(() => {
    // Limpa a sessão antes de cada teste
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  // Função auxiliar para montar as rotas do teste
  function renderRotas(allowedRoles: Array<'tutor' | 'aluno' | 'admin'>) {
    return render(
      <MemoryRouter initialEntries={['/rota-protegida']}>
        <Routes>
          <Route path="/login" element={<div data-testid="pagina-login">Página de Login</div>} />
          
          <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
            <Route path="/rota-protegida" element={<div data-testid="conteudo-protegido">Conteúdo Protegido</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
  }

  it('redirecciona para /login se não houver token ou utilizador no localStorage', () => {
    // Cenário: localStorage está vazio
    renderRotas(['tutor']);

    // Verifica se redireccionou para o login e não renderizou o conteúdo protegido
    expect(screen.getByTestId('pagina-login')).toBeInTheDocument();
    expect(screen.queryByTestId('conteudo-protegido')).not.toBeInTheDocument();
  });

  it('renderiza o UnauthorizedPage se o utilizador não tiver a permissão exigida', () => {
    // Cenário: Utilizador logado como ALUNO
    localStorage.setItem('@token', 'fake-jwt-token');
    localStorage.setItem('@user', JSON.stringify({ tipo: 'ALUNO' }));

    // A rota exige papel de 'tutor'
    renderRotas(['tutor']);

    // Verifica se bloqueou na página de não autorizado
    expect(screen.getByTestId('unauthorized-page')).toBeInTheDocument();
    expect(screen.queryByTestId('conteudo-protegido')).not.toBeInTheDocument();
    expect(screen.queryByTestId('pagina-login')).not.toBeInTheDocument();
  });

  it('permite o acesso ao conteúdo protegido se o utilizador for PROFESSOR (normalizado para tutor)', () => {
    // Cenário: Utilizador logado como PROFESSOR
    localStorage.setItem('@token', 'fake-jwt-token');
    localStorage.setItem('@user', JSON.stringify({ tipo: 'PROFESSOR' }));

    // A rota exige papel de 'tutor'
    renderRotas(['tutor']);

    // Verifica se o Outlet foi renderizado com sucesso
    expect(screen.getByTestId('conteudo-protegido')).toBeInTheDocument();
    expect(screen.queryByTestId('unauthorized-page')).not.toBeInTheDocument();
  });

  it('permite o acesso ao conteúdo protegido se o utilizador for ALUNO e a rota permitir alunos', () => {
    // Cenário: Utilizador logado como ALUNO
    localStorage.setItem('@token', 'fake-jwt-token');
    // Qualquer string diferente das de tutor será normalizada para 'aluno'
    localStorage.setItem('@user', JSON.stringify({ tipo: 'ESTUDANTE' })); 

    // A rota exige papel de 'aluno'
    renderRotas(['aluno']);

    // Verifica se o Outlet foi renderizado com sucesso
    expect(screen.getByTestId('conteudo-protegido')).toBeInTheDocument();
  });
});