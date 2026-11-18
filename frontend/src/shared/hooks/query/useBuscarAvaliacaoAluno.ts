import { useQuery } from '@tanstack/react-query';
import { avaliacaoService } from '../../services/avaliacaoService.ts';

export function useBuscarAvaliacaoAluno(sessaoId: string, alunoId: string, enabled = true) {
    return useQuery({
        queryKey: ['avaliacoes', 'detalhes', 'sessao', sessaoId, 'aluno', alunoId],
        queryFn: () => avaliacaoService.obterAvaliacao(sessaoId, alunoId),
        staleTime: 0,
        refetchOnMount: true,
        refetchOnWindowFocus: true,
        enabled: enabled,
    });
}
