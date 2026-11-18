import { useMutation, useQueryClient } from '@tanstack/react-query';
import { criarSessao, type SessaoRequest } from '../../services/sessaoService.ts';

export function useCriarSessao() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (dados: SessaoRequest) => criarSessao(dados),
        onSuccess: async (_sessao, dados) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'listas'] }),
                queryClient.invalidateQueries({ queryKey: ['problemas', 'feedback', dados.problema] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas'] }),
            ]);
        },
    });
}
