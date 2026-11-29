import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import {
    atualizarProblema,
    buscarProblemaPorId,
    buscarProblemasPorTurma,
    criarProblema,
    excluirProblema,
} from './problemasService';

const problemaMock = {
    id: 'p1',
    titulo: 'Problema 1',
    dataInicio: '2026-03-01',
    dataFim: '2026-03-20',
};

describe('problemasService', () => {
    it('executa operações CRUD de problemas com os endpoints esperados', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/turmas/t1/problemas`, () => HttpResponse.json([problemaMock])),
            http.get(`${API_BASE_URL}/api/problemas/p1`, () => HttpResponse.json(problemaMock)),
            http.post(`${API_BASE_URL}/api/turmas/t1/problemas`, () => HttpResponse.json(problemaMock, { status: 201 })),
            http.put(`${API_BASE_URL}/api/problemas/p1`, () => HttpResponse.json({ ...problemaMock, titulo: 'Atualizado' })),
            http.delete(`${API_BASE_URL}/api/problemas/p1`, () => new HttpResponse(null, { status: 204 })),
        );

        await expect(buscarProblemasPorTurma('t1')).resolves.toEqual([problemaMock]);
        await expect(buscarProblemaPorId('p1')).resolves.toEqual(problemaMock);
        await expect(
            criarProblema('t1', { titulo: 'Problema 1', dataInicio: '2026-03-01', dataFim: '2026-03-20' }),
        ).resolves.toEqual(problemaMock);
        await expect(
            atualizarProblema('p1', { titulo: 'Atualizado', dataInicio: '2026-03-01', dataFim: '2026-03-20' }),
        ).resolves.toMatchObject({ titulo: 'Atualizado' });
        await expect(excluirProblema('p1')).resolves.toBeUndefined();
    });

    it('extrai mensagens de erro de negócio e de validação do DTO', async () => {
        server.use(
            http.post(`${API_BASE_URL}/api/turmas/t1/problemas`, () =>
                HttpResponse.json({ erro: 'Período fora do intervalo da turma.' }, { status: 400 }),
            ),
            http.put(`${API_BASE_URL}/api/problemas/p1`, () =>
                HttpResponse.json({ titulo: 'Título não pode ser vazio.' }, { status: 400 }),
            ),
            http.delete(`${API_BASE_URL}/api/problemas/p1`, () =>
                HttpResponse.json({ error: 'Conflict' }, { status: 409 }),
            ),
        );

        await expect(
            criarProblema('t1', { titulo: 'P', dataInicio: '2026-01-01', dataFim: '2026-01-02' }),
        ).rejects.toThrow('Período fora do intervalo da turma.');
        await expect(
            atualizarProblema('p1', { titulo: '', dataInicio: '2026-01-01', dataFim: '2026-01-02' }),
        ).rejects.toThrow('Título não pode ser vazio.');
        await expect(excluirProblema('p1')).rejects.toThrow('Conflict');
    });
});
