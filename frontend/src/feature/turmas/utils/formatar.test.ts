import { describe, expect, it } from 'vitest';
import { formatarNota } from './formatar';

describe('formatarNota', () => {
    it('formata notas com exatamente uma casa decimal no padrão pt-BR', () => {
        expect(formatarNota(0)).toBe('0,0');
        expect(formatarNota(8)).toBe('8,0');
        expect(formatarNota(7.5)).toBe('7,5');
        expect(formatarNota(10)).toBe('10,0');
    });

    it('arredonda valores com mais de uma casa decimal', () => {
        expect(formatarNota(8.46)).toBe('8,5');
        expect(formatarNota(8.44)).toBe('8,4');
    });
});
