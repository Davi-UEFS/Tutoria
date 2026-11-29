import { inflateRawSync } from 'node:zlib';

// Lê uma entrada do XLSX gerado pelo relatório, usando o diretório central do ZIP.
export function lerEntradaXlsx(arquivo: Buffer, nome: string): string {
  const fim = arquivo.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (fim < 0) throw new Error('O relatório recebido não é um XLSX');
  let registro = arquivo.readUInt32LE(fim + 16);
  for (let i = 0; i < arquivo.readUInt16LE(fim + 10); i++) {
    const tamanhoNome = arquivo.readUInt16LE(registro + 28);
    const entrada = arquivo.toString('utf8', registro + 46, registro + 46 + tamanhoNome);
    if (entrada === nome) {
      const local = arquivo.readUInt32LE(registro + 42);
      const inicio = local + 30 + arquivo.readUInt16LE(local + 26) + arquivo.readUInt16LE(local + 28);
      const conteudo = arquivo.subarray(inicio, inicio + arquivo.readUInt32LE(registro + 20));
      const compressao = arquivo.readUInt16LE(registro + 10);
      if (compressao === 0) return conteudo.toString('utf8');
      if (compressao === 8) return inflateRawSync(conteudo).toString('utf8');
      throw new Error(`Compressão XLSX inesperada em ${nome}`);
    }
    registro += 46 + tamanhoNome + arquivo.readUInt16LE(registro + 30) + arquivo.readUInt16LE(registro + 32);
  }
  throw new Error(`Entrada ${nome} ausente no relatório`);
}
