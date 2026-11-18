import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    turmaService,
    type AtualizarTurmaPayload,
} from '../../services/turmaService.ts';

export function useAtualizarTurma() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, dados }: { id: string; dados: AtualizarTurmaPayload }) =>
            turmaService.atualizarTurma(id, dados),
        onSuccess: async (_turma, { id }) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['turmas', 'listas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'detalhes', id] }),
                queryClient.invalidateQueries({ queryKey: ['sessoes'] }),
                queryClient.invalidateQueries({ queryKey: ['chamadas'] }),
                queryClient.invalidateQueries({ queryKey: ['avaliacoes'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas', id] }),
            ]);
        },
    });
}
