import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { relatorioService } from './relatorioService';

const MIME_PDF = 'application/pdf';
const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

describe('relatorioService', () => {
    it('gera relatório de turma em PDF enviando query params e header Accept corretos', async () => {
        let paramsRecebidos = '';
        let acceptRecebido: string | null = null;

        server.use(
            http.get(`${API_BASE_URL}/api/relatorios/turmas/t1/pdf`, ({ request }) => {
                paramsRecebidos = new URL(request.url).searchParams.toString();
                acceptRecebido = request.headers.get('accept');
                return new HttpResponse(new Uint8Array([37, 80, 68, 70]), {
                    status: 200,
                    headers: { 'Content-Type': `${MIME_PDF};charset=UTF-8` },
                });
            }),
        );

        const blob = await relatorioService.gerar('t1', {
            formato: 'pdf',
            escopo: 'turma',
            incluirPresenca: true,
            incluirDetalhes: false,
            incluirCargos: true,
        });

        expect(blob).toBeInstanceOf(Blob);
        expect(blob?.size).toBeGreaterThan(0);
        expect(paramsRecebidos).toBe('incluirPresenca=true&incluirDetalhes=false&incluirCargos=true');
        expect(acceptRecebido).toBe(MIME_PDF);
    });

    it('gera relatório por problema em Excel (.xlsx -> endpoint /excel)', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/relatorios/turmas/t1/problemas/p1/excel`, () =>
                new HttpResponse(new Uint8Array([80, 75, 3, 4]), {
                    status: 200,
                    headers: { 'Content-Type': MIME_XLSX },
                }),
            ),
        );

        const blob = await relatorioService.gerar('t1', {
            formato: 'xlsx',
            escopo: 'problema',
            problemaId: 'p1',
            incluirPresenca: true,
            incluirDetalhes: true,
            incluirCargos: false,
        });

        expect(blob).toBeInstanceOf(Blob);
        expect(blob?.size).toBe(4);
    });

    it('gera relatório por sessão em Excel (.xlsx -> endpoint /sessoes/{id}/excel)', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/relatorios/turmas/t1/sessoes/s1/excel`, () =>
                new HttpResponse(new Uint8Array([80, 75, 3, 4]), {
                    status: 200,
                    headers: { 'Content-Type': MIME_XLSX },
                }),
            ),
        );

        const blob = await relatorioService.gerar('t1', {
            formato: 'xlsx',
            escopo: 'sessao',
            sessaoId: 's1',
            incluirPresenca: true,
            incluirDetalhes: true,
            incluirCargos: false,
        });

        expect(blob).toBeInstanceOf(Blob);
        expect(blob?.size).toBe(4);
    });

    it('rejeita quando escopo é "problema" mas problemaId não foi informado', async () => {
        await expect(
            relatorioService.gerar('t1', {
                formato: 'pdf',
                escopo: 'problema',
                incluirPresenca: true,
                incluirDetalhes: true,
                incluirCargos: false,
            }),
        ).rejects.toThrow('Selecione um problema para gerar o relatório.');
    });

    it('rejeita quando escopo é "sessao" mas sessaoId não foi informado', async () => {
        await expect(
            relatorioService.gerar('t1', {
                formato: 'pdf',
                escopo: 'sessao',
                incluirPresenca: true,
                incluirDetalhes: true,
                incluirCargos: false,
            }),
        ).rejects.toThrow('Selecione uma sessão para gerar o relatório.');
    });

    it('retorna null quando o servidor responde HTTP 204 (sem dados)', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/relatorios/turmas/t1/pdf`, () =>
                new HttpResponse(null, { status: 204 }),
            ),
        );

        const resultado = await relatorioService.gerar('t1', {
            formato: 'pdf',
            escopo: 'turma',
            incluirPresenca: true,
            incluirDetalhes: true,
            incluirCargos: false,
        });

        expect(resultado).toBeNull();
    });

    it('lança erro quando o arquivo retornado está vazio ou possui MIME inesperado', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/relatorios/turmas/t1/pdf`, () =>
                new HttpResponse('<html>erro</html>', {
                    status: 200,
                    headers: { 'Content-Type': 'text/html' },
                }),
            ),
        );

        await expect(
            relatorioService.gerar('t1', {
                formato: 'pdf',
                escopo: 'turma',
                incluirPresenca: true,
                incluirDetalhes: true,
                incluirCargos: false,
            }),
        ).rejects.toThrow('O servidor não retornou um arquivo no formato solicitado.');
    });

    it('extrai mensagem JSON de erro recebida dentro de um Blob e trata 403/404', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/relatorios/turmas/t1/pdf`, () =>
                new HttpResponse(JSON.stringify({ erro: 'Turma arquivada sem permissão.' }), {
                    status: 400,
                    headers: { 'Content-Type': 'application/json' },
                }),
            ),
        );
        await expect(
            relatorioService.gerar('t1', {
                formato: 'pdf',
                escopo: 'turma',
                incluirPresenca: true,
                incluirDetalhes: true,
                incluirCargos: false,
            }),
        ).rejects.toThrow('Turma arquivada sem permissão.');

        server.use(
            http.get(`${API_BASE_URL}/api/relatorios/turmas/t1/pdf`, () =>
                new HttpResponse(null, { status: 403 }),
            ),
        );
        await expect(
            relatorioService.gerar('t1', {
                formato: 'pdf',
                escopo: 'turma',
                incluirPresenca: true,
                incluirDetalhes: true,
                incluirCargos: false,
            }),
        ).rejects.toThrow('Você não tem permissão para gerar este relatório.');

        server.use(
            http.get(`${API_BASE_URL}/api/relatorios/turmas/t1/pdf`, () =>
                new HttpResponse(null, { status: 404 }),
            ),
        );
        await expect(
            relatorioService.gerar('t1', {
                formato: 'pdf',
                escopo: 'turma',
                incluirPresenca: true,
                incluirDetalhes: true,
                incluirCargos: false,
            }),
        ).rejects.toThrow('O serviço de relatório, a turma, o problema ou a sessão não foi encontrado.');
    });
});
