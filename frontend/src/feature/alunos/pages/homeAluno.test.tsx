import { screen, waitFor, within } from '@testing-library/react';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { API_BASE_URL } from '../../../shared/services/api';
import type { InscricaoResponse } from '../../../shared/services/inscricaoService';
import HomeAlunoPage from './homeAluno';

function renderHome() {
  return renderWithQueryClient(
    <MemoryRouter initialEntries={['/aluno/turmas']}>
      <HomeAlunoPage />
    </MemoryRouter>
  );
}

describe('HomeAlunoPage (integração)', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('@token', 'token-aluno-teste');
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renderiza o cabeçalho, saudação ao aluno e cards de turmas', async () => {
    renderHome();

    // Saudação padrão
    expect(screen.getByText(/Boas-vindas,/i)).toBeInTheDocument();
    expect(screen.getByText(/João!/i)).toBeInTheDocument();

    // Seção Minhas turmas
    expect(screen.getByText('Minhas turmas')).toBeInTheDocument();

    expect(await screen.findByRole('heading', { name: 'Turma A' })).toBeInTheDocument();
    expect(screen.getByText('Bianca Santana')).toBeInTheDocument();
    expect(screen.getByText('Problema 1')).toBeInTheDocument();
    expect(screen.getByText('Ativa')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Turma B' })).toBeInTheDocument();
    expect(screen.getByText('Paulo Freire')).toBeInTheDocument();
    expect(screen.getByText('Problema 3')).toBeInTheDocument();
    expect(screen.getByText('Encerrada')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /adicionar turma/i })).toBeInTheDocument();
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

  it('atualiza a listagem e o cache ao entrar em uma turma pelo código', async () => {
    const novaInscricao: InscricaoResponse = {
      aluno_id: 'aluno-1',
      turma_id: 'turma-3',
      tutorNome: 'Tutor Responsável',
      nomeTurma: 'Turma Adicionada',
      nomeDisciplina: 'NOVA TURMA (ABC123)',
      dataIngresso: '2026-10-13',
      ativa: true,
      turmaAtiva: true,
      problemaAtual: 'Problema 1',
    };
    const inscricoes: InscricaoResponse[] = [];
    let consultasTurmas = 0;
    let codigoEnviado: string | undefined;

    server.use(
      http.get(`${API_BASE_URL}/api/me/turmas`, ({ request }) => {
        consultasTurmas += 1;
        const ativa = new URL(request.url).searchParams.get('ativa') === 'true';
        const content = inscricoes.filter(inscricao => inscricao.ativa === ativa);
        return HttpResponse.json({
          content,
          totalPages: 1,
          totalElements: content.length,
          number: 0,
          size: 100,
        });
      }),
      http.post(`${API_BASE_URL}/api/turmas/inscricao`, async ({ request }) => {
        const dados = await request.json() as { codigoConvite: string };
        codigoEnviado = dados.codigoConvite;
        inscricoes.push(novaInscricao);
        return HttpResponse.json(novaInscricao, { status: 201 });
      }),
    );

    const user = userEvent.setup();
    const { queryClient } = renderHome();
    expect(await screen.findByText(/Insira o código fornecido pelo seu tutor/i)).toBeInTheDocument();
    expect(consultasTurmas).toBe(2);

    await user.click(screen.getByRole('button', { name: /adicionar turma/i }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByPlaceholderText('Ex: AFF36B'), 'ABC123');
    await user.click(within(dialog).getByRole('button', { name: /^entrar$/i }));

    expect(await screen.findByRole('heading', { name: 'Turma Adicionada' })).toBeInTheDocument();
    expect(codigoEnviado).toBe('ABC123');
    expect(consultasTurmas).toBe(4);
    expect(queryClient.getQueryData(['turmas', 'listas', 'aluno'])).toEqual([novaInscricao]);
  });
});
