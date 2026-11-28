import { useMutation, useQueryClient } from '@tanstack/react-query';
import { atualizarProblema, type Problema } from '../../services/problemasService.ts';

export function useAtualizarProblema() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, dados }: { id: string; dados: Omit<Problema, 'id'> }) =>
            atualizarProblema(id, dados),
        onSuccess: async (_problema, { id }) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['problemas', 'listas'] }),
                queryClient.invalidateQueries({ queryKey: ['problemas', 'detalhes', id] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'listas', 'aluno'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'historico-desempenho'] }),
            ]);
        },
    });
}
