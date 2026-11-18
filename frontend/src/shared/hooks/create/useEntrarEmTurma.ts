import { useMutation, useQueryClient } from '@tanstack/react-query';
import { inscricaoService } from '../../services/inscricaoService.ts';

export function useEntrarEmTurma() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (codigoConvite: string) => inscricaoService.entrarEmTurma(codigoConvite),
        onSuccess: async (inscricao) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['turmas', 'listas', 'aluno'] }),
                queryClient.invalidateQueries({ queryKey: ['alunos', 'listas', 'turma', inscricao.turma_id] }),
                queryClient.invalidateQueries({ queryKey: ['chamadas'] }),
                queryClient.invalidateQueries({ queryKey: ['avaliacoes'] }),
                queryClient.invalidateQueries({ queryKey: ['problemas', 'feedback'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas', inscricao.turma_id] }),
            ]);
        },
    });
}
