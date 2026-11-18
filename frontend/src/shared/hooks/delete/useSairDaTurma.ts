import { useMutation, useQueryClient } from '@tanstack/react-query';
import { inscricaoService } from '../../services/inscricaoService.ts';

export function useSairDaTurma() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (turmaId: string) => inscricaoService.sairDaTurma(turmaId),
        onSuccess: async (_resultado, turmaId) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['turmas', 'listas', 'aluno'] }),
                queryClient.invalidateQueries({ queryKey: ['alunos', 'listas', 'turma', turmaId] }),
                queryClient.invalidateQueries({ queryKey: ['chamadas'] }),
                queryClient.invalidateQueries({ queryKey: ['avaliacoes'] }),
                queryClient.invalidateQueries({ queryKey: ['problemas', 'feedback'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas', turmaId] }),
            ]);
        },
    });
}
