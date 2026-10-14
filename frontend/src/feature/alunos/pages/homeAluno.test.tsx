import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import HomeAlunoPage from './homeAluno';

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/home']}>
      <HomeAlunoPage />
    </MemoryRouter>
  );
}

describe('HomeAlunoPage (integração)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renderiza o cabeçalho, saudação ao aluno e cards de turmas', async () => {
    renderHome();

    // Saudação padrão
    expect(screen.getByText(/Boas-vindas,/i)).toBeInTheDocument();
    expect(screen.getByText(/João!/i)).toBeInTheDocument();

    // Seção Minhas turmas
    expect(screen.getByText('Minhas turmas')).toBeInTheDocument();

    // Cards iniciais de turmas
    await waitFor(() => {
      expect(screen.getByText('ENGENHARIA DE SOFTWARE')).toBeInTheDocument();
      expect(screen.getByText('Bianca Santana')).toBeInTheDocument();
      expect(screen.getByText('Problema 1')).toBeInTheDocument();
      expect(screen.getByText('Ativo')).toBeInTheDocument();

      expect(screen.getByText('MI - ESTRUTURA DE DADOS')).toBeInTheDocument();
      expect(screen.getByText('Paulo Freire')).toBeInTheDocument();
      expect(screen.getByText('Problema 3')).toBeInTheDocument();
      expect(screen.getByText('Finalizado')).toBeInTheDocument();
    });

    // Botão FAB de adicionar turma
    expect(screen.getByRole('button', { name: /adicionar turma/i })).toBeInTheDocument();
  });

  it('exibe o nome do usuário a partir do localStorage', () => {
    localStorage.setItem(
      '@user',
      JSON.stringify({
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
    expect(screen.getByText('LINK:')).toBeInTheDocument();

    // Cancelar
    const cancelarBtn = screen.getByRole('button', { name: /cancelar/i });
    await user.click(cancelarBtn);

    await waitFor(() => {
      expect(screen.queryByText('Encontre sua sala com um código ou link')).not.toBeInTheDocument();
    });
  });

  it('adiciona uma nova turma ao submeter um código no modal', async () => {
    const user = userEvent.setup();
    renderHome();

    const fabButton = screen.getByRole('button', { name: /adicionar turma/i });
    await user.click(fabButton);

    const inputCodigo = screen.getByPlaceholderText('Ex: AFF36B');
    await user.type(inputCodigo, 'ABC123');

    // Botão Entrar do campo de código
    const botoesEntrar = screen.getAllByRole('button', { name: /entrar/i });
    await user.click(botoesEntrar[0]);

    // Nova turma adicionada na listagem
    await waitFor(() => {
      expect(screen.getByText(/NOVA TURMA \(ABC123\)/i)).toBeInTheDocument();
    });
  });

  it('abre a sidebar pelo menu do cabeçalho e permite alternar para Notificações', async () => {
    const user = userEvent.setup();
    renderHome();

    const menuButton = screen.getByRole('button', { name: /abrir menu de navegação/i });
    await user.click(menuButton);

    // Sidebar aberta com perfil e itens de navegação
    expect(screen.getByText('Estudante')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /notificações/i })).toBeInTheDocument();

    // Clicar em Notificações
    const notificacoesNav = screen.getByRole('button', { name: /notificações/i });
    await user.click(notificacoesNav);

    // Visualização de notificações é exibida
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Notificações' })).toBeInTheDocument();
      expect(screen.getByText('Autoavaliação Disponível · Sessão 03')).toBeInTheDocument();
      expect(screen.getByText('Nota do Problema 1 Publicada')).toBeInTheDocument();
      expect(screen.getByText('PENDENTE')).toBeInTheDocument();
      expect(screen.getByText('NOTA LANÇADA')).toBeInTheDocument();
    });
  });
});
