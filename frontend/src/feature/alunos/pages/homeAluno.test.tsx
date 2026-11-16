import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import HomeAlunoPage from './homeAluno';

// Cria uma instância limpa do QueryClient para cada teste
function renderHome() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false, // Desativa retentativas automáticas nos testes para falhar mais rápido se houver erro
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/aluno/turmas']}>
        <HomeAlunoPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('HomeAlunoPage (integração)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renderiza o cabeçalho, saudação ao aluno e estado inicial/carregamento', async () => {
    renderHome();

    // Saudação padrão
    expect(screen.getByText(/Boas-vindas,/i)).toBeInTheDocument();
    expect(screen.getByText(/João!/i)).toBeInTheDocument();

    // Seção Minhas turmas
    expect(screen.getByText('Minhas turmas')).toBeInTheDocument();

    // Como o hook busca da API real/mockada, validamos o estado de loading ou ausência inicial
    // (ou aguardamos o carregamento assíncrono do TanStack Query)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /adicionar turma/i })).toBeInTheDocument();
    });
  });

  it('exibe o nome do usuário a partir do localStorage', () => {
    localStorage.setItem(
      '@user',
      JSON.stringify({
        id: 'user-123',
        nome: 'Maria Fernandes',
        tipo: 'ALUNO',
      })
    );

    renderHome();

    expect(screen.getByText(/Maria!/i)).toBeInTheDocument();
  });

  it('abre o modal "Entrar em sala" pelo botão FAB e permite cancelamento', async () => {
    const user = userEvent.setup();
    renderHome();

    const fabButton = screen.getByRole('button', { name: /adicionar turma/i });
    await user.click(fabButton);

    // Modal deve estar visível
    expect(screen.getByText('Entrar em sala')).toBeInTheDocument();
    expect(screen.getByText('Encontre sua sala com um código ou link')).toBeInTheDocument();
    expect(screen.getByText('CÓDIGO:')).toBeInTheDocument();

    // Cancelar
    const cancelarBtn = screen.getByRole('button', { name: /cancelar/i });
    await user.click(cancelarBtn);

    await waitFor(() => {
      expect(screen.queryByText('Encontre sua sala com um código ou link')).not.toBeInTheDocument();
    });
  });
});