import { useMutation, useQueryClient } from '@tanstack/react-query';
import { atualizarSessao, type SessaoAtualizarRequest } from '../../services/sessaoService.ts';

export function useAtualizarSessao() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (dados: SessaoAtualizarRequest) => atualizarSessao(dados),
        onSuccess: async (_sessao, dados) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'listas'] }),
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'detalhes', dados.sessao] }),
                queryClient.invalidateQueries({ queryKey: ['chamadas', 'detalhes', dados.sessao] }),
                queryClient.invalidateQueries({ queryKey: ['avaliacoes', 'detalhes', 'sessao', dados.sessao] }),
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'feedback', dados.sessao] }),
                queryClient.invalidateQueries({ queryKey: ['problemas', 'feedback'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'historico-desempenho'] }),
            ]);
        },
    });
}
