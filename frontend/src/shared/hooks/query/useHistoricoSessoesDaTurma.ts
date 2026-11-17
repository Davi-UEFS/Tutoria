import { useQuery } from '@tanstack/react-query';
import { listarHistoricoSessoesPorTurma } from '../../services/sessaoService.ts';

export function useHistoricoSessoesDaTurma(
    turmaId: string,
    page = 0,
    size = 20,
    dataAntesDe: string,
    enabled: boolean = true
) {
    return useQuery({
        queryKey: ['sessoes', 'listas', 'turma', turmaId, 'historico', { page, size, dataAntesDe }],
        queryFn: () => listarHistoricoSessoesPorTurma(turmaId, dataAntesDe, page, size),
        enabled
    });
}
