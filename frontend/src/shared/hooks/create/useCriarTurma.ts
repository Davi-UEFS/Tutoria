import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    turmaService,
    type CriarTurmaPayload,
} from '../../services/turmaService.ts';

export function useCriarTurma() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (dados: CriarTurmaPayload) =>
            turmaService.criarTurma(dados),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ['turmas', 'listas'],
            });
        },
    });
}