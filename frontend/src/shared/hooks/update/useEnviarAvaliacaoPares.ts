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
            await queryClient.invalidateQueries({
                queryKey: ['avaliacoes', 'detalhes', 'sessao', sessaoId, 'minhas'],
            });
        },
    });
}
