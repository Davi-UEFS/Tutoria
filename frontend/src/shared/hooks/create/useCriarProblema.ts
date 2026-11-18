import { useMutation, useQueryClient } from '@tanstack/react-query';
import { criarProblema, type Problema } from '../../services/problemasService.ts';

export function useCriarProblema() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ turmaId, dados }: { turmaId: string; dados: Omit<Problema, 'id'> }) =>
            criarProblema(turmaId, dados),
        onSuccess: async (_problema, { turmaId }) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['problemas', 'listas', 'turma', turmaId] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'listas', 'aluno'] }),
            ]);
        },
    });
}
