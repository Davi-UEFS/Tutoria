import { describe, expect, it } from 'vitest';
import type { Sessao } from '../services/sessaoService';
import { obterNumeroSessaoNaTurma } from './numeroSessao';

function criarSessao(overrides: Partial<Sessao> & Pick<Sessao, 'id' | 'dataPlanejada'>): Sessao {
    return {
        problemaId: 'prob-1',
        status: 'PLANEJADA',
        autoavaliacao: false,
        avaliacaoPares: false,
        ...overrides,
    };
}

describe('obterNumeroSessaoNaTurma', () => {
    it('numera sessões em ordem cronológica por dataPlanejada começando em 1', () => {
        const sessoes: Sessao[] = [
            criarSessao({ id: 's3', dataPlanejada: '2026-04-20' }),
            criarSessao({ id: 's1', dataPlanejada: '2026-04-05' }),
            criarSessao({ id: 's2', dataPlanejada: '2026-04-12' }),
        ];

        expect(obterNumeroSessaoNaTurma(sessoes, 's1')).toBe(1);
        expect(obterNumeroSessaoNaTurma(sessoes, 's2')).toBe(2);
        expect(obterNumeroSessaoNaTurma(sessoes, 's3')).toBe(3);
    });

    it('usa o id em ordem lexicográfica como desempate para sessões na mesma data', () => {
        const sessoes: Sessao[] = [
            criarSessao({ id: 'sessao-b', dataPlanejada: '2026-04-10' }),
            criarSessao({ id: 'sessao-a', dataPlanejada: '2026-04-10' }),
        ];

        expect(obterNumeroSessaoNaTurma(sessoes, 'sessao-a')).toBe(1);
        expect(obterNumeroSessaoNaTurma(sessoes, 'sessao-b')).toBe(2);
    });

    it('desconsidera sessões arquivadas na contagem e retorna null para a própria arquivada', () => {
        const sessoes: Sessao[] = [
            criarSessao({ id: 's1', dataPlanejada: '2026-04-01', status: 'ARQUIVADA' }),
            criarSessao({ id: 's2', dataPlanejada: '2026-04-08', status: 'CONCLUIDA' }),
            criarSessao({ id: 's3', dataPlanejada: '2026-04-15', status: 'EM_ANDAMENTO' }),
        ];

        expect(obterNumeroSessaoNaTurma(sessoes, 's1')).toBeNull();
        expect(obterNumeroSessaoNaTurma(sessoes, 's2')).toBe(1);
        expect(obterNumeroSessaoNaTurma(sessoes, 's3')).toBe(2);
    });

    it('retorna null quando a lista está vazia ou o id não existe', () => {
        expect(obterNumeroSessaoNaTurma([], 'inexistente')).toBeNull();
        expect(
            obterNumeroSessaoNaTurma([criarSessao({ id: 's1', dataPlanejada: '2026-04-01' })], 's99'),
        ).toBeNull();
    });

    it('não muta o array original de sessões', () => {
        const sessoes: Sessao[] = [
            criarSessao({ id: 's2', dataPlanejada: '2026-05-10' }),
            criarSessao({ id: 's1', dataPlanejada: '2026-05-01' }),
        ];

        obterNumeroSessaoNaTurma(sessoes, 's1');

        expect(sessoes.map((s) => s.id)).toEqual(['s2', 's1']);
    });
});
