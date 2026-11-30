import { describe, expect, it } from 'vitest';
import { formatarDataPlanejada, formatarHorarioLocal } from './dataHora';

describe('dataHora', () => {
    describe('formatarDataPlanejada', () => {
        it('formata uma data ISO simples para o padrão pt-BR sem deslocar o dia', () => {
            expect(formatarDataPlanejada('2026-03-05')).toBe('05/03/2026');
            expect(formatarDataPlanejada('2026-01-01')).toBe('01/01/2026');
            expect(formatarDataPlanejada('2026-12-31')).toBe('31/12/2026');
        });

        it('aceita data em ano bissexto', () => {
            expect(formatarDataPlanejada('2024-02-29')).toBe('29/02/2024');
        });

        it('extrai apenas os 10 primeiros caracteres quando recebe timestamp ISO completo', () => {
            expect(formatarDataPlanejada('2026-11-19T00:00:00Z')).toBe('19/11/2026');
        });
    });

    describe('formatarHorarioLocal', () => {
        it('retorna null quando o valor é ausente ou vazio', () => {
            expect(formatarHorarioLocal()).toBeNull();
            expect(formatarHorarioLocal(null)).toBeNull();
            expect(formatarHorarioLocal('')).toBeNull();
        });

        it('converte horários UTC para o fuso America/Sao_Paulo no formato HH:mm', () => {
            expect(formatarHorarioLocal('2026-11-19T13:45:00Z')).toBe('10:45');
            expect(formatarHorarioLocal('2026-06-15T01:30:00Z')).toBe('22:30');
            expect(formatarHorarioLocal('2026-06-15T03:05:00Z')).toBe('00:05');
        });
    });
});
