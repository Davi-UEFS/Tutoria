import { useMutation, useQueryClient } from '@tanstack/react-query';
import { marcarNotificacaoComoVisualizada } from '../services/notificacaoService';

export function useMarcarNotificacaoVisualizada() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: marcarNotificacaoComoVisualizada,
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ['notificacoes', 'aluno'],
            });
        },
    });
}
