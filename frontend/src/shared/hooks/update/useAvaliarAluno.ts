import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    avaliacaoService,
    type AvaliarAlunoPayload,
} from '../../services/avaliacaoService.ts';

export function useAvaliarAluno() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ sessaoId, alunoId, dados }: {
            sessaoId: string;
            alunoId: string;
            dados: AvaliarAlunoPayload;
        }) => avaliacaoService.avaliarAluno(sessaoId, alunoId, dados),
        onSuccess: async (avaliacao) => {
            await queryClient.cancelQueries({
                queryKey: ['avaliacoes', 'detalhes', 'sessao', avaliacao.sessaoId, 'aluno', avaliacao.alunoId],
            });
            queryClient.setQueryData(
                ['avaliacoes', 'detalhes', 'sessao', avaliacao.sessaoId, 'aluno', avaliacao.alunoId],
                avaliacao,
            );
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ['sessoes', 'feedback', avaliacao.sessaoId, avaliacao.alunoId],
                }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'historico-desempenho'] }),
            ]);
        },
    });
}
