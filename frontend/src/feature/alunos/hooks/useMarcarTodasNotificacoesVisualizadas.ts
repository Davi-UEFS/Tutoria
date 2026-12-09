import { useMutation, useQueryClient } from '@tanstack/react-query';
import { marcarTodasNotificacoesComoVisualizadas } from '../services/notificacaoService';
import type { Notificacao } from '../types';

const listaNotificacoesKey = ['notificacoes', 'aluno'] as const;
const contagemNotificacoesKey = ['notificacoes', 'aluno', 'nao-visualizadas'] as const;

export function useMarcarTodasNotificacoesVisualizadas() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: marcarTodasNotificacoesComoVisualizadas,
        onMutate: async () => {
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

            if (notificacoesAnteriores) {
                queryClient.setQueryData<Notificacao[]>(
                    listaNotificacoesKey,
                    notificacoesAnteriores.map((notificacao) => ({
                        ...notificacao,
                        visualizada: true,
                    })),
                );
            }

            if (contagemAnterior !== undefined) {
                queryClient.setQueryData(contagemNotificacoesKey, 0);
            }

            return { notificacoesAnteriores, contagemAnterior };
        },
        onError: (_erro, _variaveis, contexto) => {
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
