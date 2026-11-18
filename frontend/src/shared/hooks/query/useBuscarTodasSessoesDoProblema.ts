import { useQuery } from '@tanstack/react-query';
import { listarTodasSessoesPorProblema } from '../../services/sessaoService.ts';

export function useBuscarTodasSessoesDoProblema(problemaId: string) {
    return useQuery({
        queryKey: ['sessoes', 'listas', 'problema', problemaId, 'completa'],
        queryFn: () => listarTodasSessoesPorProblema(problemaId)
    });
}
