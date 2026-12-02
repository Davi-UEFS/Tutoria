import { useMutation, useQueryClient } from '@tanstack/react-query';
import { marcarNotificacaoComoVisualizada } from '../services/notificacaoService';
import type { Notificacao } from '../types';

const listaNotificacoesKey = ['notificacoes', 'aluno'] as const;
const contagemNotificacoesKey = ['notificacoes', 'aluno', 'nao-visualizadas'] as const;

export function useMarcarNotificacaoVisualizada() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: marcarNotificacaoComoVisualizada,
        onMutate: async (notificacaoId) => {
            await Promise.all([
                queryClient.cancelQueries({ queryKey: listaNotificacoesKey }),
                queryClient.cancelQueries({ queryKey: contagemNotificacoesKey }),
            ]);

            const notificacoesAnteriores = queryClient.getQueryData<Notificacao[]>(
                listaNotificacoesKey,
            );
            const contagemAnterior = queryClient.getQueryData<number>(
                contagemNotificacoesKey,
            );
            const jaVisualizada = notificacoesAnteriores?.some(
                (notificacao) => notificacao.id === notificacaoId && notificacao.visualizada,
            );

            if (notificacoesAnteriores) {
                queryClient.setQueryData<Notificacao[]>(
                    listaNotificacoesKey,
                    notificacoesAnteriores.map((notificacao) =>
                        notificacao.id === notificacaoId
                            ? { ...notificacao, visualizada: true }
                            : notificacao,
                    ),
                );
            }

            if (contagemAnterior !== undefined && !jaVisualizada) {
                queryClient.setQueryData(
                    contagemNotificacoesKey,
                    Math.max(0, contagemAnterior - 1),
                );
            }

            return { notificacoesAnteriores, contagemAnterior };
        },
        onError: (_erro, _notificacaoId, contexto) => {
            if (contexto?.notificacoesAnteriores) {
                queryClient.setQueryData(listaNotificacoesKey, contexto.notificacoesAnteriores);
            }
            if (contexto?.contagemAnterior !== undefined) {
                queryClient.setQueryData(contagemNotificacoesKey, contexto.contagemAnterior);
            }
        },
        onSettled: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: listaNotificacoesKey }),
                queryClient.invalidateQueries({ queryKey: contagemNotificacoesKey }),
            ]);
        },
    });
}
