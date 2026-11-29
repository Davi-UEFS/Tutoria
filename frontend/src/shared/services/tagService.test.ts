import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { tagService, type Tag } from './tagService';

describe('tagService', () => {
    it('executa listar, criar, excluir, listarDoAluno, adicionar e remover', async () => {
        const tag: Tag = { id: 'tag-1', nome: 'Participativo' };
        let queryListar = '';

        server.use(
            http.get(`${API_BASE_URL}/api/tags`, ({ request }) => {
                queryListar = new URL(request.url).searchParams.toString();
                return HttpResponse.json({ content: [tag], number: 0, totalPages: 1, last: true });
            }),
            http.post(`${API_BASE_URL}/api/tags`, () => HttpResponse.json(tag, { status: 201 })),
            http.delete(`${API_BASE_URL}/api/tags/tag-1`, () => new HttpResponse(null, { status: 204 })),
            http.get(`${API_BASE_URL}/api/chamada/part-1/tags`, () => HttpResponse.json([tag])),
            http.post(`${API_BASE_URL}/api/chamada/part-1/tags/tag-1`, () => new HttpResponse(null, { status: 204 })),
            http.delete(`${API_BASE_URL}/api/chamada/part-1/tags/tag-1`, () => new HttpResponse(null, { status: 204 })),
        );

        const pagina = await tagService.listar(1, 8);
        expect(queryListar).toBe('page=1&size=8&sort=nome%2Casc');
        expect(pagina.content).toEqual([tag]);
        await expect(tagService.criar('Participativo')).resolves.toEqual(tag);
        await expect(tagService.excluir('tag-1')).resolves.toBeUndefined();
        await expect(tagService.listarDoAluno('part-1')).resolves.toEqual([tag]);
        await expect(tagService.adicionar('part-1', 'tag-1')).resolves.toBeUndefined();
        await expect(tagService.remover('part-1', 'tag-1')).resolves.toBeUndefined();
    });

    it('salvarSelecao calcula diff contra estado atual: adiciona apenas novas e remove apenas desmarcadas', async () => {
        const tagA: Tag = { id: 'a', nome: 'A' };
        const tagB: Tag = { id: 'b', nome: 'B' };
        const tagC: Tag = { id: 'c', nome: 'C' };

        const adicionadas: string[] = [];
        const removidas: string[] = [];
        let consultas = 0;

        server.use(
            http.get(`${API_BASE_URL}/api/chamada/part-1/tags`, () => {
                consultas += 1;
                // 1ª consulta: estado anterior [A, B]; 2ª consulta: estado final [B, C]
                return HttpResponse.json(consultas === 1 ? [tagA, tagB] : [tagB, tagC]);
            }),
            http.post(`${API_BASE_URL}/api/chamada/part-1/tags/:tagId`, ({ params }) => {
                adicionadas.push(String(params.tagId));
                return new HttpResponse(null, { status: 204 });
            }),
            http.delete(`${API_BASE_URL}/api/chamada/part-1/tags/:tagId`, ({ params }) => {
                removidas.push(String(params.tagId));
                return new HttpResponse(null, { status: 204 });
            }),
        );

        const resultado = await tagService.salvarSelecao('part-1', [tagB, tagC]);

        expect(adicionadas).toEqual(['c']);
        expect(removidas).toEqual(['a']);
        expect(consultas).toBe(2);
        expect(resultado).toEqual([tagB, tagC]);
    });
});
