import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    turmaService
} from '../../services/turmaService.ts';

export function useArquivarTurma() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) =>
            turmaService.arquivarTurma(id),
        onSuccess: async (_resultado, id) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['turmas', 'listas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'detalhes', id] }),
                queryClient.invalidateQueries({ queryKey: ['avaliacoes'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas', id] }),
            ]);
        },
    });
}
