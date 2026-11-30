import { describe, expect, it } from 'vitest';
import type { InscricaoResponse } from './inscricaoService';
import { mapearInscricaoParaTurma } from './mapearInscricaoParaTurma';

describe('mapearInscricaoParaTurma', () => {
    it('mapeia todos os campos de uma inscrição ativa corretamente', () => {
        const inscricao: InscricaoResponse = {
            aluno_id: 'a1',
            turma_id: 't1',
            tutorNome: 'Prof. Carlos',
            nomeTurma: 'Turma A',
            nomeDisciplina: 'EXA854',
            dataIngresso: '2026-03-01',
            ativa: true,
            problemaAtual: 'Problema 2',
        };

        expect(mapearInscricaoParaTurma(inscricao)).toEqual({
            id: 't1',
            nome: 'Turma A',
            tutor: 'Prof. Carlos',
            problemaAtual: 'Problema 2',
            status: 'ativo',
        });
    });

    it('usa fallbacks de disciplina, problema alternativo e status finalizado quando inativa', () => {
        const inscricao: InscricaoResponse = {
            aluno_id: 'a1',
            turma_id: 't2',
            tutorNome: '',
            nomeTurma: '',
            nomeDisciplina: 'Engenharia de Software',
            dataIngresso: '2025-08-01',
            ativa: false,
            problema: 'Problema Legado',
        };

        expect(mapearInscricaoParaTurma(inscricao)).toEqual({
            id: 't2',
            nome: 'Engenharia de Software',
            tutor: 'Tutor não informado',
            problemaAtual: 'Problema Legado',
            status: 'finalizado',
        });
    });

    it('aplica textos padrão quando nome, disciplina, tutor e problema estão vazios', () => {
        const inscricao: InscricaoResponse = {
            aluno_id: 'a1',
            turma_id: 't3',
            tutorNome: '',
            nomeTurma: '',
            nomeDisciplina: '',
            dataIngresso: '2026-01-01',
            ativa: true,
        };

        expect(mapearInscricaoParaTurma(inscricao)).toEqual({
            id: 't3',
            nome: 'Turma sem nome',
            tutor: 'Tutor não informado',
            problemaAtual: 'Não disponível',
            status: 'ativo',
        });
    });
});
