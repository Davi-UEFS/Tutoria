export function baixarArquivoRelatorio(
    arquivo: Blob,
    identificador: string,
    formato: 'xlsx' | 'pdf',
    tipoEscopo: 'turma' | 'sessao' = 'turma',
): void {
    const nomeIdentificador = identificador.replace(/[^a-zA-Z0-9_-]/g, '_');
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement('a');

    link.href = url;
    link.download = `relatorio-${tipoEscopo}-${nomeIdentificador}.${formato}`;

    document.body.appendChild(link);

    try {
        link.click();
    } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
}