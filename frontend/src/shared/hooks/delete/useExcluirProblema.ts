import { useMutation, useQueryClient } from '@tanstack/react-query';
import { excluirProblema } from '../../services/problemasService.ts';

export function useExcluirProblema() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => excluirProblema(id),
        onSuccess: async (_resultado, id) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['problemas', 'listas'] }),
                queryClient.invalidateQueries({ queryKey: ['problemas', 'detalhes', id] }),
                queryClient.invalidateQueries({ queryKey: ['sessoes'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'listas', 'aluno'] }),
                queryClient.invalidateQueries({ queryKey: ['avaliacoes'] }),
                queryClient.invalidateQueries({ queryKey: ['problemas', 'feedback', id] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas'] }),
            ]);
        },
    });
}
