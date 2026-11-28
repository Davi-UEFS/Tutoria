import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    autoavaliacaoService,
    type AutoavaliacaoRequestDTO,
} from '../../services/autoavaliacaoService.ts';

export function useEnviarAutoavaliacao() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ sessaoId, dados }: {
            sessaoId: string;
            dados: AutoavaliacaoRequestDTO;
        }) => autoavaliacaoService.enviarAutoavaliacao(sessaoId, dados),
        onSuccess: async (avaliacao, { sessaoId }) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['avaliacoes', 'detalhes', 'sessao', sessaoId, 'minhas'] }),
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'feedback', sessaoId, avaliacao.avaliadoId] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'historico-desempenho'] }),
            ]);
        },
    });
}
