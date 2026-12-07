import { useQuery } from '@tanstack/react-query';
import { inscricaoService } from '../../services/inscricaoService';

export function useMinhasTurmasAluno(atualizarAutomaticamente = false) {
    return useQuery({
        queryKey: ['turmas', 'listas', 'aluno'],
        queryFn: () => inscricaoService.listarMinhasTurmas(),
        enabled: !!localStorage.getItem('@token'),
        refetchOnMount: 'always',
        refetchOnWindowFocus: 'always',
        refetchInterval: atualizarAutomaticamente ? 5_000 : false,
    });
}
