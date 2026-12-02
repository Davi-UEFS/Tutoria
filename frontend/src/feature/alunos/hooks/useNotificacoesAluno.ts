import { useQuery } from '@tanstack/react-query';
import { listarNotificacoesAluno } from '../services/notificacaoService';

export function useNotificacoesAluno(enabled = true) {
    return useQuery({
        queryKey: ['notificacoes', 'aluno'],
        queryFn: listarNotificacoesAluno,
        enabled: enabled && Boolean(localStorage.getItem('@token')),
    });
}
