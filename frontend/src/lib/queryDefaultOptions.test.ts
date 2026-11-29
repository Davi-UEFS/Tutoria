import { describe, expect, it } from 'vitest';
import { queryClient } from './queryDefaultOptions';

describe('queryDefaultOptions', () => {
    it('configura opções padrão esperadas de cache e retry no QueryClient', () => {
        const queries = queryClient.getDefaultOptions().queries;

        expect(queries?.staleTime).toBe(1000 * 60 * 2);
        expect(queries?.gcTime).toBe(1000 * 60 * 30);
        expect(queries?.refetchOnWindowFocus).toBe(false);
        expect(queries?.retry).toBe(1);
    });
});
