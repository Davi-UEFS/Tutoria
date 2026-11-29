import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { buscarTurma, mapearTurmaParaSala } from './salaGeralService';
import type { TurmaResponseDTO } from './turmaService';

function criarTurmaDto(overrides: Partial<TurmaResponseDTO> = {}): TurmaResponseDTO {
    return {
        id: 't1',
        nome: 'Engenharia de Software',
        nomeDisciplina: 'EXA854',
        professorNome: 'Prof. Davi',
        codigoConvite: 'ABC123',
        dataInicioPeriodo: '2026-03-10',
        dataFimPeriodo: '2026-07-10',
        cargaHoraria: 60,
        ativa: true,
        bloqueada: false,
        pesoTutor: 60,
        pesoAutovaliacao: 20,
        pesoAvaliacaoPares: 20,
        autoavaliacao: true,
        avaliacaoPares: true,
        criacao: '2026-03-01',
        linkAcesso: 'https://tutoria.app/entrar/ABC123',
        ...overrides,
    };
}

describe('salaGeralService', () => {
    it('mapearTurmaParaSala calcula semestre .1 (jan-jun) e .2 (jul-dez) corretamente', () => {
        const s1 = mapearTurmaParaSala(criarTurmaDto({ dataInicioPeriodo: '2026-06-30' }));
        const s2 = mapearTurmaParaSala(criarTurmaDto({ dataInicioPeriodo: '2026-07-01' }));

        expect(s1.semestre).toBe('2026.1');
        expect(s2.semestre).toBe('2026.2');
    });

    it('mapearTurmaParaSala aplica defaults seguros para campos opcionais', () => {
        const sala = mapearTurmaParaSala(
            criarTurmaDto({
                codigoConvite: undefined as unknown as string,
                linkAcesso: undefined,
                professorNome: undefined as unknown as string,
            }),
        );

        expect(sala).toMatchObject({
            codigoConvite: null,
            linkAcesso: null,
            professorNome: '',
        });
    });

    it('buscarTurma consulta GET /api/turmas/:id e devolve TurmaSala mapeada', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/turmas/t1`, () =>
                HttpResponse.json(criarTurmaDto({ dataInicioPeriodo: '2026-08-15' })),
            ),
        );

        const sala = await buscarTurma('t1');

        expect(sala).toEqual({
            id: 't1',
            nome: 'Engenharia de Software',
            semestre: '2026.2',
            ativa: true,
            codigoConvite: 'ABC123',
            linkAcesso: 'https://tutoria.app/entrar/ABC123',
            professorNome: 'Prof. Davi',
        });
    });
});
