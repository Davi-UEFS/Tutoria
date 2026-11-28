import type { Sessao } from '../services/sessaoService';

export function obterNumeroSessaoNaTurma(
    sessoes: readonly Sessao[],
    sessaoId: string,
): number | null {
    const sessoesOrdenadas = sessoes
        .filter((sessao) => sessao.status !== 'ARQUIVADA')
        .slice()
        .sort((a, b) => a.dataPlanejada.localeCompare(b.dataPlanejada) || a.id.localeCompare(b.id));
    const indice = sessoesOrdenadas.findIndex((sessao) => sessao.id === sessaoId);

    return indice >= 0 ? indice + 1 : null;
}
