import { api } from '../../../shared/services/api';
import type { Notificacao } from '../types';

interface NotificacaoApiResponse {
    id: string;
    tipo: 'SESSAO_DISPONIVEL' | 'AVALIACAO_ABERTA' | 'NOTAS_LANCADAS';
    titulo: string;
    descricao: string;
    criadaEm: string;
    visualizada: boolean;
    sessaoId: string;
    turmaId: string;
}

const apresentacaoPorTipo: Record<
    NotificacaoApiResponse['tipo'],
    { tipo: Notificacao['tipo']; badgeLabel: string; acaoLabel: string }
> = {
    SESSAO_DISPONIVEL: {
        tipo: 'info',
        badgeLabel: 'Sessão',
        acaoLabel: 'Ver sessão',
    },
    AVALIACAO_ABERTA: {
        tipo: 'pendente',
        badgeLabel: 'Avaliação',
        acaoLabel: 'Avaliar',
    },
    NOTAS_LANCADAS: {
        tipo: 'nota',
        badgeLabel: 'Nota',
        acaoLabel: 'Ver sessão',
    },
};

function formatarTempo(criadaEm: string): string {
    const data = new Date(criadaEm);
    const segundos = Math.floor((Date.now() - data.getTime()) / 1000);

    if (!Number.isFinite(segundos) || segundos < 0) {
        return 'agora';
    }

    const unidades: Array<{
        unidade: Intl.RelativeTimeFormatUnit;
        segundos: number;
    }> = [
        { unidade: 'year', segundos: 31_536_000 },
        { unidade: 'month', segundos: 2_592_000 },
        { unidade: 'week', segundos: 604_800 },
        { unidade: 'day', segundos: 86_400 },
        { unidade: 'hour', segundos: 3_600 },
        { unidade: 'minute', segundos: 60 },
    ];

    const formatador = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

    for (const { unidade, segundos: duracao } of unidades) {
        if (segundos >= duracao) {
            return formatador.format(-Math.floor(segundos / duracao), unidade);
        }
    }

    return 'agora';
}

function mapearNotificacao(notificacao: NotificacaoApiResponse): Notificacao {
    const apresentacao = apresentacaoPorTipo[notificacao.tipo];
    const caminhoSessao = `/aluno/turmas/${encodeURIComponent(notificacao.turmaId)}/sessoes`;
    const acaoUrl = notificacao.tipo === 'AVALIACAO_ABERTA'
        ? `${caminhoSessao}/${encodeURIComponent(notificacao.sessaoId)}/avaliar`
        : caminhoSessao;

    return {
        id: notificacao.id,
        tipo: apresentacao.tipo,
        titulo: notificacao.titulo,
        descricao: notificacao.descricao,
        tempo: formatarTempo(notificacao.criadaEm),
        badgeLabel: apresentacao.badgeLabel,
        acaoLabel: apresentacao.acaoLabel,
        acaoUrl,
        visualizada: notificacao.visualizada,
    };
}

export async function listarNotificacoesAluno(): Promise<Notificacao[]> {
    const { data } = await api.get<NotificacaoApiResponse[]>(
        '/api/alunos/me/notificacoes',
    );
    return data.map(mapearNotificacao);
}

export async function buscarContagemNotificacoesNaoVisualizadas(): Promise<number> {
    const { data } = await api.get<number>(
        '/api/alunos/me/notificacoes/nao-visualizadas/contagem',
    );
    return data;
}

export async function marcarNotificacaoComoVisualizada(
    notificacaoId: string,
): Promise<void> {
    await api.patch(
        `/api/alunos/me/notificacoes/${encodeURIComponent(notificacaoId)}/visualizada`,
    );
}

export async function marcarTodasNotificacoesComoVisualizadas(): Promise<void> {
    await api.patch('/api/alunos/me/notificacoes/visualizadas');
}
