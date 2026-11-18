import { useMutation, useQueryClient } from '@tanstack/react-query';
import { inscricaoService } from '../../services/inscricaoService.ts';

export function useExpulsarAluno() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ turmaId, alunoId }: { turmaId: string; alunoId: string }) =>
            inscricaoService.expulsarAluno(turmaId, alunoId),
        onSuccess: async (_resultado, { turmaId }) => {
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
