import { useQuery } from '@tanstack/react-query';
import { inscricaoService } from '../../services/inscricaoService';

export function useMinhasTurmasAluno(
    userId: string,
    enabled = true,
) {
    return useQuery({
        queryKey: ['turmas', 'listas', 'aluno', userId],
        queryFn: () => inscricaoService.listarMinhasTurmas(),
        enabled: enabled && !!userId,
    });
}