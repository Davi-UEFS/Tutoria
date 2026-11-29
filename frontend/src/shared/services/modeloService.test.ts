import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import {
    atualizarModelo,
    buscarModeloPorId,
    cadastrarModelo,
    excluirModelo,
    listarModelos,
    modeloService,
} from './modeloService';

describe('modeloService', () => {
    it('listarModelos envia termo tratado (trim) e paginação correta', async () => {
        let queryRecebida = '';

        server.use(
            http.get(`${API_BASE_URL}/api/modelos`, ({ request }) => {
                queryRecebida = new URL(request.url).searchParams.toString();
                return HttpResponse.json({
                    content: [{ id: 'm1', nome: 'Modelo PBL', codigoDisciplina: 'EXA854' }],
                    totalElements: 1,
                    totalPages: 1,
                    size: 5,
                    number: 1,
                });
            }),
        );

        const pagina = await listarModelos('  EXA854  ', 1, 5);
        expect(queryRecebida).toBe('termo=EXA854&page=1&size=5');
        expect(pagina.content).toHaveLength(1);
    });

    it('listarModelos omite termo quando em branco', async () => {
        let temTermo = true;

        server.use(
            http.get(`${API_BASE_URL}/api/modelos`, ({ request }) => {
                temTermo = new URL(request.url).searchParams.has('termo');
                return HttpResponse.json({ content: [], totalElements: 0, totalPages: 0, size: 10, number: 0 });
            }),
        );

        await listarModelos('   ');
        expect(temTermo).toBe(false);
    });

    it('modeloService.listarModelos percorre todas as páginas com sort id,asc', async () => {
        const paginasConsultadas: number[] = [];

        server.use(
            http.get(`${API_BASE_URL}/api/modelos`, ({ request }) => {
                const url = new URL(request.url);
                const page = Number(url.searchParams.get('page'));
                paginasConsultadas.push(page);
                return HttpResponse.json({
                    content: [{ id: `m-${page}`, nome: `Modelo ${page}`, codigoDisciplina: 'EXA' }],
                    totalElements: 2,
                    totalPages: 2,
                    size: 100,
                    number: page,
                });
            }),
        );

        const todos = await modeloService.listarModelos();
        expect(paginasConsultadas).toEqual([0, 1]);
        expect(todos.map((m) => m.id)).toEqual(['m-0', 'm-1']);
    });

    it('executa CRUD completo (buscarModeloPorId, cadastrarModelo, atualizarModelo, excluirModelo)', async () => {
        const modelo = { id: 'm1', nome: 'Modelo 1', codigoDisciplina: 'EXA100', criterios: [] };

        server.use(
            http.get(`${API_BASE_URL}/api/modelos/m1`, () => HttpResponse.json(modelo)),
            http.post(`${API_BASE_URL}/api/modelos`, () => HttpResponse.json(modelo, { status: 201 })),
            http.put(`${API_BASE_URL}/api/modelos/m1`, () => HttpResponse.json({ ...modelo, nome: 'Editado' })),
            http.delete(`${API_BASE_URL}/api/modelos/m1`, () => new HttpResponse(null, { status: 204 })),
        );

        await expect(buscarModeloPorId('m1')).resolves.toEqual(modelo);
        await expect(cadastrarModelo({ nome: 'Modelo 1', codigoDisciplina: 'EXA100', criterios: [] })).resolves.toEqual(modelo);
        await expect(atualizarModelo('m1', { nome: 'Editado', codigoDisciplina: 'EXA100', criterios: [] })).resolves.toMatchObject({ nome: 'Editado' });
        await expect(excluirModelo('m1')).resolves.toBeUndefined();
    });

    it('extrai erro de negócio, validação de campo DTO e fallback message', async () => {
        server.use(
            http.post(`${API_BASE_URL}/api/modelos`, () =>
                HttpResponse.json({ erro: 'Código já existente.' }, { status: 409 }),
            ),
        );
        await expect(cadastrarModelo({ nome: 'X', codigoDisciplina: 'EXA', criterios: [] })).rejects.toThrow(
            'Código já existente.',
        );

        server.use(
            http.post(`${API_BASE_URL}/api/modelos`, () =>
                HttpResponse.json({ status: 400, nome: 'Nome é obrigatório.' }, { status: 400 }),
            ),
        );
        await expect(cadastrarModelo({ nome: '', codigoDisciplina: 'EXA', criterios: [] })).rejects.toThrow(
            'Nome é obrigatório.',
        );

        server.use(
            http.delete(`${API_BASE_URL}/api/modelos/m1`, () =>
                HttpResponse.json({ message: 'Modelo vinculado a turma ativa.' }, { status: 409 }),
            ),
        );
        await expect(excluirModelo('m1')).rejects.toThrow('Modelo vinculado a turma ativa.');
    });
});
