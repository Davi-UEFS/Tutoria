import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    autoavaliacaoService,
    type LiberacaoAvaliacoesRequestDTO,
} from '../../services/autoavaliacaoService.ts';

export function useAtualizarLiberacaoAvaliacoes() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ sessaoId, dados }: {
            sessaoId: string;
            dados: LiberacaoAvaliacoesRequestDTO;
        }) => autoavaliacaoService.atualizarLiberacao(sessaoId, dados),
        onSuccess: async (_resultado, { sessaoId }) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['avaliacoes', 'progresso', 'sessao', sessaoId] }),
                queryClient.invalidateQueries({ queryKey: ['avaliacoes', 'detalhes', 'sessao', sessaoId, 'minhas'] }),
            ]);
        },
    });
}
