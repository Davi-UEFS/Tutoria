import { api } from '../../../shared/services/api';

export interface AutoavaliacaoRequest {
    nota: number;
    justificativa?: string;
}

export interface NotaColegaRequest {
    avaliadoId: string;
    nota: number;
    justificativa?: string;
}

export interface AvaliacaoParesLoteRequest {
    avaliacoes: NotaColegaRequest[];
}

/**
 * Envia a autoavaliação do aluno para a sessão.
 * TODO: RETIFICAR: o endpoint foi presumido porque o controller ainda não existe.
 */
export async function enviarAutoavaliacao(
    sessaoId: string,
    dados: AutoavaliacaoRequest,
): Promise<void> {
    // TODO: RETIFICAR: alinhar URL e método HTTP ao controller definitivo.
    await api.post(`/api/sessoes/${sessaoId}/avaliacoes/autoavaliacao`, dados);
}

/**
 * Envia em lote as avaliações de pares da sessão.
 * TODO: RETIFICAR: o endpoint foi presumido porque o controller ainda não existe.
 */
export async function enviarAvaliacaoPares(
    sessaoId: string,
    dados: AvaliacaoParesLoteRequest,
): Promise<void> {
    // TODO: RETIFICAR: alinhar URL e método HTTP ao controller definitivo.
    await api.post(`/api/sessoes/${sessaoId}/avaliacoes/pares`, dados);
}

/**
 * Retificação de autoavaliação, de acordo com RetificacaoAutoavaliacaoRequestDTO.
 * Ainda não é chamada pela tela.
 */
export async function retificarAutoavaliacao(
    sessaoId: string,
    dados: { novaNota: number; justificativa: string },
): Promise<void> {
    // TODO: RETIFICAR: confirmar endpoint, método HTTP e regras de permissão no controller.
    await api.patch(`/api/sessoes/${sessaoId}/avaliacoes/autoavaliacao/retificacao`, dados);
}
