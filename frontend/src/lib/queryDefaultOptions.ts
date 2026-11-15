import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient(
    {
        defaultOptions: {
            queries: {
                staleTime: 1000 * 60 * 2, // Considera cache valido por 2m
                gcTime: 1000 * 60 * 30, // Cache inativo dura 30m antes de ser apagado
                refetchOnWindowFocus: false, // Nao busca de novo ao voltar para a aba
                retry: 1,   // Tenta novamente 1x em reqs falhas
            }
        }
    });