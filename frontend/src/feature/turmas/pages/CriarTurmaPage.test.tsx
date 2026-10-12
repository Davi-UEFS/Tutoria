import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { CriarTurmaPage } from './CriarTurmaPage';

const API_BASE = 'http://localhost:8080';

function renderPagina() {
  return render(
    <MemoryRouter initialEntries={['/turmas/criar']}>
      <Routes>
        <Route path="/turmas/criar" element={<CriarTurmaPage />} />
        <Route path="/home-tutor" element={<div data-testid="pagina-home-tutor" />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('CriarTurmaPage (Integração)', () => {
  beforeEach(() => {
    server.use(
      http.get(`${API_BASE}/api/modelos`, () => {
        return HttpResponse.json([]);
      })
    );
  });

  it('desabilita o botão de submit quando a soma dos pesos não é 100%', async () => {
    const user = userEvent.setup();
    renderPagina();

    const inputsNumber = screen.getAllByRole('spinbutton');
    await user.clear(inputsNumber[0]);
    await user.type(inputsNumber[0], '10');

    const submitButton = screen.getByRole('button', { name: /criar/i });
    expect(submitButton).toBeDisabled();
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('exibe erro retornado pela API quando o cadastro falha', async () => {
    server.use(
      http.post(`${API_BASE}/api/turmas`, () =>
        // Manda o status de erro e checamos o Fallback Genérico para segurança
        HttpResponse.json({ message: 'Erro.' }, { status: 400 })
      )
    );

    const user = userEvent.setup({ delay: null });
    const { container } = renderPagina();

    await user.type(screen.getByPlaceholderText('EX: Turma 2026.1 - Algoritmos I'), 'Turma de Teste');
    await user.type(screen.getByPlaceholderText('EX: Algoritmos e Programação I'), 'Algoritmos');
    await user.type(screen.getByPlaceholderText('60'), '80h');

    // Preenche campos obrigatórios para o formulário permitir o submit
    const dateInputs = container.querySelectorAll('input[type="date"]');
    fireEvent.change(dateInputs[0], { target: { value: '2026-01-01' } });
    fireEvent.change(dateInputs[1], { target: { value: '2026-06-30' } });

    const submitButton = screen.getByRole('button', { name: /criar/i });
    await user.click(submitButton);

    // Espera a notificação padrão caso o 'err.message' da camada de network não seja populado pelo serviço
    expect(await screen.findByText(/Ocorreu um erro ao cadastrar a turma|Erro/i)).toBeInTheDocument();
    expect(screen.queryByTestId('pagina-home-tutor')).not.toBeInTheDocument();
  });

  it('cadastra a turma com problema e navega para /home-tutor', async () => {
    let bodyEnviado: any = null;

    server.use(
      http.post(`${API_BASE}/api/turmas`, async ({ request }) => {
        bodyEnviado = await request.json();
        return HttpResponse.json({ id: '123', nome: 'Turma Nova' }, { status: 201 });
      })
    );

    const user = userEvent.setup({ delay: null });
    const { container } = renderPagina();

    await user.type(screen.getByPlaceholderText('EX: Turma 2026.1 - Algoritmos I'), 'Turma Nova PBL');
    await user.type(screen.getByPlaceholderText('EX: Algoritmos e Programação I'), 'PBL 101');
    await user.type(screen.getByPlaceholderText('60'), '100');

    const dateInputs = container.querySelectorAll('input[type="date"]');
    fireEvent.change(dateInputs[0], { target: { value: '2026-01-01' } });
    fireEvent.change(dateInputs[1], { target: { value: '2026-06-30' } });

    await user.click(screen.getByRole('button', { name: /adicionar problema/i }));
    const dialog = await screen.findByRole('dialog');
    
    await user.type(within(dialog).getByLabelText('Nome do problema'), 'Problema 01 - O Começo');
    
    const dialogDateInputs = dialog.querySelectorAll('input[type="date"]');
    fireEvent.change(dialogDateInputs[0], { target: { value: '2026-01-05' } });
    fireEvent.change(dialogDateInputs[1], { target: { value: '2026-01-15' } });

    await user.click(within(dialog).getByRole('button', { name: /adicionar/i }));

    expect(await screen.findByText('Problema 01 - O Começo')).toBeInTheDocument();

    // Utilizamos findByRole (async) em vez de getByRole (sync) para aguardar
    // a transição de fechamento do Dialog do Material-UI terminar.
    const submitButton = await screen.findByRole('button', { name: /^criar$/i });
    expect(submitButton).not.toBeDisabled();
    await user.click(submitButton);

    expect(await screen.findByTestId('pagina-home-tutor')).toBeInTheDocument();

    expect(bodyEnviado).not.toBeNull();
    expect(bodyEnviado.nome).toBe('Turma Nova PBL');
    expect(bodyEnviado.cargaHoraria).toBe(100);
  });
});