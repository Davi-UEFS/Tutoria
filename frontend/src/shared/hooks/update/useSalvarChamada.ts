import { useMutation, useQueryClient } from '@tanstack/react-query';
import { chamadaService, type RegistrarChamadaPayload } from '../../services/chamadaService.ts';

export function useSalvarChamada() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (dados: RegistrarChamadaPayload) => chamadaService.salvarChamada(dados),
        onSuccess: async (_resultado, dados) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['chamadas', 'detalhes', dados.sessaoId] }),
                queryClient.invalidateQueries({ queryKey: ['avaliacoes', 'detalhes', 'sessao', dados.sessaoId] }),
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'feedback', dados.sessaoId] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'historico-desempenho'] }),
            ]);
        },
    });
}
