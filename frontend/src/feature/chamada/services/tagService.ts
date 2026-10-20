import { api } from '../../../shared/services/api';

export interface Tag {
    id: string;
    nome: string;
}

interface PaginaTags {
    content: Tag[];
    last: boolean;
}

export const tagService = {
    async listar(): Promise<Tag[]> {
        const tags: Tag[] = [];
        let pagina = 0;
        let ultima = false;

        // Percorre a paginação para não ocultar opções do catálogo.
        while (!ultima) {
            const { data } = await api.get<PaginaTags>('/api/tags', {
                params: {
                    page: pagina,
                    size: 100,
                    sort: 'nome,asc',
                },
            });

            tags.push(...data.content);
            ultima = data.last || data.content.length === 0;
            pagina += 1;
        }

        return [...new Map(tags.map((tag) => [tag.id, tag])).values()];
    },

    async criar(nome: string): Promise<Tag> {
        const { data } = await api.post<Tag>('/api/tags', { nome });
        return data;
    },

    async excluir(tagId: string): Promise<void> {
        await api.delete(`/api/tags/${tagId}`);
    },

    async listarDoAluno(participacaoId: string): Promise<Tag[]> {
        const { data } = await api.get<Tag[]>(
            `/api/chamada/${participacaoId}/tags`,
        );

        return data;
    },

    async adicionar(participacaoId: string, tagId: string): Promise<void> {
        await api.post(`/api/chamada/${participacaoId}/tags/${tagId}`);
    },

    async remover(participacaoId: string, tagId: string): Promise<void> {
        await api.delete(`/api/chamada/${participacaoId}/tags/${tagId}`);
    },

    async salvarSelecao(
        participacaoId: string,
        selecionadas: Tag[],
    ): Promise<Tag[]> {
        // Consulta o estado real também nas tentativas após uma falha parcial.
        const atuais = await tagService.listarDoAluno(participacaoId);
        const idsAtuais = new Set(atuais.map((tag) => tag.id));
        const idsSelecionados = new Set(selecionadas.map((tag) => tag.id));

        for (const tag of selecionadas) {
            if (!idsAtuais.has(tag.id)) {
                await tagService.adicionar(participacaoId, tag.id);
            }
        }

        for (const tag of atuais) {
            if (!idsSelecionados.has(tag.id)) {
                await tagService.remover(participacaoId, tag.id);
            }
        }

        return tagService.listarDoAluno(participacaoId);
    },
};