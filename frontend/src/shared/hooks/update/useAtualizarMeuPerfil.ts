import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    alunoService,
    type AlunoAtualizacaoRequest,
} from '../../services/alunoService.ts';

export function useAtualizarMeuPerfil() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (dados: AlunoAtualizacaoRequest) =>
            alunoService.atualizarMeuPerfil(dados),
        onSuccess: async (perfil) => {
            await queryClient.cancelQueries({ queryKey: ['usuarios', 'detalhes', perfil.id] });
            queryClient.setQueryData(['usuarios', 'detalhes', perfil.id], perfil);

            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['alunos', 'listas'] }),
                queryClient.invalidateQueries({ queryKey: ['chamadas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'listas'] }),
                queryClient.invalidateQueries({ queryKey: ['turmas', 'detalhes'] }),
            ]);
        },
    });
}
