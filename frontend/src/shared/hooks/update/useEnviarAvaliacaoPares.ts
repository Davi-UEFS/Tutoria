import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    autoavaliacaoService,
    type AvaliacaoParesLoteRequestDTO,
} from '../../services/autoavaliacaoService.ts';

export function useEnviarAvaliacaoPares() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ sessaoId, dados }: {
            sessaoId: string;
            dados: AvaliacaoParesLoteRequestDTO;
        }) => autoavaliacaoService.enviarAvaliacaoPares(sessaoId, dados),
        onSuccess: async (_avaliacoes, { sessaoId }) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['avaliacoes', 'detalhes', 'sessao', sessaoId, 'minhas'] }),
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'feedback', sessaoId] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'historico-desempenho'] }),
            ]);
        },
    });
}
