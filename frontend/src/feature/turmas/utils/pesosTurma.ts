export const normalizarPesosTurmaParaPercentual = (pesos: readonly number[]) => {
    const pesosEmFracao = pesos.every(peso => peso <= 1)
        && Math.abs(pesos.reduce((soma, peso) => soma + peso, 0) - 1) < 0.01;

    return pesos.map(peso => pesosEmFracao ? peso * 100 : peso);
};
