import { useQuery } from '@tanstack/react-query';
import { buscarContagemNotificacoesNaoVisualizadas } from '../services/notificacaoService';

export function useContagemNotificacoesAluno(enabled = true) {
    return useQuery({
        queryKey: ['notificacoes', 'aluno', 'nao-visualizadas'],
        queryFn: buscarContagemNotificacoesNaoVisualizadas,
        enabled: enabled && Boolean(localStorage.getItem('@token')),
    });
}
