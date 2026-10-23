export function baixarArquivoRelatorio(
    arquivo: Blob,
    turmaId: string,
    formato: 'xlsx' | 'pdf',
): void {
    const identificador = turmaId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement('a');

    link.href = url;
    link.download = `relatorio-turma-${identificador}.${formato}`;

    document.body.appendChild(link);

    try {
        link.click();
    } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
}