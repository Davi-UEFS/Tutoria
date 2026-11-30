import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { API_BASE_URL } from '../../../shared/services/api';
import { buscarHistoricoDesempenho } from './historicoDesempenhoService';

describe('historicoDesempenhoService', () => {
    it('busca histórico de desempenho encodando o turmaId na URL', async () => {
        const dto = {
            turmaId: 'turma/1',
            mediaFinalTurma: 8.4,
            alunos: [],
        };

        server.use(
            http.get(`${API_BASE_URL}/api/turmas/${encodeURIComponent('turma/1')}/historico-desempenho`, () =>
                HttpResponse.json(dto),
            ),
        );

        await expect(buscarHistoricoDesempenho('turma/1')).resolves.toEqual(dto);
    });
});
