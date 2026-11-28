import { useMutation, useQueryClient } from '@tanstack/react-query';
import { arquivarSessao } from '../../services/sessaoService.ts';

export function useArquivarSessao() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => arquivarSessao(id),
        onSuccess: async (_resultado, id) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'listas'] }),
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'detalhes', id] }),
                queryClient.invalidateQueries({ queryKey: ['avaliacoes', 'detalhes', 'sessao', id] }),
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'feedback', id] }),
                queryClient.invalidateQueries({ queryKey: ['problemas', 'feedback'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'historico-desempenho'] }),
            ]);
        },
    });
}
