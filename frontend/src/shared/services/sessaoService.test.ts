import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import {
    arquivarSessao,
    atualizarSessao,
    buscarSessao,
    criarSessao,
    listarHistoricoSessoesPorTurma,
    listarSessoesPorProblema,
    listarSessoesPorTurma,
    listarTodasSessoesPorProblema,
    listarTodasSessoesPorTurma,
    obterNotaDaSessao,
    type Sessao,
} from './sessaoService';

const sessaoMock: Sessao = {
    id: 's1',
    problemaId: 'p1',
    dataPlanejada: '2026-04-10',
    status: 'PLANEJADA',
    autoavaliacao: true,
    avaliacaoPares: false,
    modeloAvaliacao: 'RUBRICAS',
};

describe('sessaoService', () => {
    it('obterNotaDaSessao consulta GET /api/sessoes/:id/nota', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/sessoes/s1/nota`, () => HttpResponse.json({ nota: 8.75 })),
        );

        await expect(obterNotaDaSessao('s1')).resolves.toEqual({ nota: 8.75 });
    });

    it('listarSessoesPorProblema e listarTodasSessoesPorProblema percorrem todas as páginas', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/problemas/p1/sessoes`, ({ request }) => {
                const page = Number(new URL(request.url).searchParams.get('page') ?? '0');
                return HttpResponse.json({
                    content: [{ ...sessaoMock, id: `s-${page}` }],
                    pageable: { pageNumber: page, pageSize: 100 },
                    totalElements: 2,
                    totalPages: 2,
                    number: page,
                    size: 100,
                    first: page === 0,
                    last: page === 1,
                    empty: false,
                });
            }),
        );

        const primeira = await listarSessoesPorProblema('p1', 0, 10);
        expect(primeira.content[0].id).toBe('s-0');

        const todas = await listarTodasSessoesPorProblema('p1');
        expect(todas.map((s) => s.id)).toEqual(['s-0', 's-1']);
    });

    it('listarSessoesPorTurma (com filtro status) e listarTodasSessoesPorTurma funcionam corretamente', async () => {
        let statusRecebido: string | null = null;

        server.use(
            http.get(`${API_BASE_URL}/api/turmas/t1/sessoes`, ({ request }) => {
                const url = new URL(request.url);
                statusRecebido = url.searchParams.get('status');
                const page = Number(url.searchParams.get('page') ?? '0');
                return HttpResponse.json({
                    content: [{ ...sessaoMock, id: `st-${page}` }],
                    pageable: { pageNumber: page, pageSize: 100 },
                    totalElements: 2,
                    totalPages: 2,
                    number: page,
                    size: 100,
                    first: page === 0,
                    last: page === 1,
                    empty: false,
                });
            }),
        );

        await listarSessoesPorTurma('t1', 0, 20, 'CONCLUIDA');
        expect(statusRecebido).toBe('CONCLUIDA');

        const todas = await listarTodasSessoesPorTurma('t1');
        expect(todas.map((s) => s.id)).toEqual(['st-0', 'st-1']);
    });

    it('listarHistoricoSessoesPorTurma envia dataAntesDe e ordenação', async () => {
        let query = '';

        server.use(
            http.get(`${API_BASE_URL}/api/turmas/t1/sessoes/historico`, ({ request }) => {
                query = new URL(request.url).searchParams.toString();
                return HttpResponse.json({
                    content: [sessaoMock],
                    pageable: { pageNumber: 0, pageSize: 20 },
                    totalElements: 1,
                    totalPages: 1,
                    number: 0,
                    size: 20,
                    first: true,
                    last: true,
                    empty: false,
                });
            }),
        );

        const pagina = await listarHistoricoSessoesPorTurma('t1', '2026-05-01', 0, 20);
        expect(query).toBe('dataAntesDe=2026-05-01&page=0&size=20&sort=dataPlanejada%2Cdesc');
        expect(pagina.content).toHaveLength(1);
    });

    it('criarSessao, atualizarSessao, arquivarSessao e buscarSessao chamam os verbos corretos', async () => {
        server.use(
            http.post(`${API_BASE_URL}/api/sessoes`, () => HttpResponse.json(sessaoMock, { status: 201 })),
            http.put(`${API_BASE_URL}/api/sessoes`, () => HttpResponse.json({ ...sessaoMock, status: 'EM_ANDAMENTO' })),
            http.patch(`${API_BASE_URL}/api/sessoes/s1/arquivar`, () => new HttpResponse(null, { status: 204 })),
            http.get(`${API_BASE_URL}/api/sessoes/s1`, () => HttpResponse.json(sessaoMock)),
        );

        const req = {
            problema: 'p1',
            dataPlanejada: '2026-04-10',
            status: 'PLANEJADA',
            autoavaliacao: true,
            avaliacaoPares: false,
        };

        await expect(criarSessao(req)).resolves.toEqual(sessaoMock);
        await expect(atualizarSessao({ ...req, sessao: 's1' })).resolves.toMatchObject({ status: 'EM_ANDAMENTO' });
        await expect(arquivarSessao('s1')).resolves.toBeUndefined();
        await expect(buscarSessao('s1')).resolves.toEqual(sessaoMock);
    });

    it('converte erros do backend em Error com mensagem extraída', async () => {
        server.use(
            http.post(`${API_BASE_URL}/api/sessoes`, () =>
                HttpResponse.json({ erro: 'Já existe sessão em andamento.' }, { status: 409 }),
            ),
            http.get(`${API_BASE_URL}/api/sessoes/s404`, () =>
                HttpResponse.json({ dataPlanejada: 'Data inválida.' }, { status: 400 }),
            ),
        );

        await expect(
            criarSessao({
                problema: 'p1',
                dataPlanejada: '2026-04-10',
                status: 'EM_ANDAMENTO',
                autoavaliacao: false,
                avaliacaoPares: false,
            }),
        ).rejects.toThrow('Já existe sessão em andamento.');

        await expect(buscarSessao('s404')).rejects.toThrow('Data inválida.');
    });
});
