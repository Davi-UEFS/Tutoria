import { useQuery } from '@tanstack/react-query';
import { inscricaoService } from '../../services/inscricaoService.ts';

export function useMinhasTurmasAluno(userId: string) {
    return useQuery({
        queryKey: ['turmas', 'listas', 'aluno', userId],
        queryFn: () => inscricaoService.listarMinhasTurmas(),
    });
}
