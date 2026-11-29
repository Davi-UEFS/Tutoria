import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import {
    cadastrarTutor,
    editarTutor,
    excluirTutor,
    listarTutores,
} from './tutorService';

const tutorMock = {
    id: 'tut-1',
    nome: 'Prof. Carlos',
    email: 'carlos@uefs.br',
    matricula: '123456',
    ativo: true,
};

describe('tutorService', () => {
    it('listarTutores envia nome com trim (e omite quando vazio) e paginação', async () => {
        const queries: string[] = [];

        server.use(
            http.get(`${API_BASE_URL}/api/usuarios/tutores`, ({ request }) => {
                queries.push(new URL(request.url).searchParams.toString());
                return HttpResponse.json({
                    content: [tutorMock],
                    totalElements: 1,
                    totalPages: 1,
                    size: 10,
                    number: 0,
                });
            }),
        );

        await listarTutores('  Carlos  ', 1, 20);
        await listarTutores('   ', 0, 10);

        expect(queries).toEqual(['nome=Carlos&page=1&size=20', 'page=0&size=10']);
    });

    it('cadastrarTutor envia POST e excluirTutor envia DELETE', async () => {
        server.use(
            http.post(`${API_BASE_URL}/api/usuarios/tutores`, () =>
                HttpResponse.json(tutorMock, { status: 201 }),
            ),
            http.delete(`${API_BASE_URL}/api/usuarios/tut-1`, () => new HttpResponse(null, { status: 204 })),
        );

        await expect(
            cadastrarTutor({ nome: 'Prof. Carlos', email: 'carlos@uefs.br', matricula: '123456' }),
        ).resolves.toEqual(tutorMock);
        await expect(excluirTutor('tut-1')).resolves.toBeUndefined();
    });

    it('editarTutor envia FormData com campos sanitizados via trim para PUT /api/usuarios/:id', async () => {
        const campos = new Map<string, FormDataEntryValue>();

        server.use(
            http.put(`${API_BASE_URL}/api/usuarios/tut-1`, async ({ request }) => {
                const formData = await request.formData();
                formData.forEach((value, key) => campos.set(key, value));
                return new HttpResponse(null, { status: 204 });
            }),
        );

        await editarTutor('tut-1', {
            nome: '  Carlos Silva  ',
            email: '  carlos@uefs.br ',
            matricula: ' 98765 ',
        });

        expect(campos.get('nome')).toBe('Carlos Silva');
        expect(campos.get('email')).toBe('carlos@uefs.br');
        expect(campos.get('matricula')).toBe('98765');
    });

    it('extrai mensagens de erro do backend (erro e validação de campo)', async () => {
        server.use(
            http.post(`${API_BASE_URL}/api/usuarios/tutores`, () =>
                HttpResponse.json({ erro: 'Matrícula já cadastrada.' }, { status: 409 }),
            ),
            http.put(`${API_BASE_URL}/api/usuarios/tut-1`, () =>
                HttpResponse.json({ email: 'E-mail inválido.' }, { status: 400 }),
            ),
        );

        await expect(
            cadastrarTutor({ nome: 'A', email: 'a@b.com', matricula: '1' }),
        ).rejects.toThrow('Matrícula já cadastrada.');

        await expect(
            editarTutor('tut-1', { nome: 'A', email: 'invalido', matricula: '1' }),
        ).rejects.toThrow('E-mail inválido.');
    });
});
