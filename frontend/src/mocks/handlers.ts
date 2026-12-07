import { http, HttpResponse } from 'msw';
import { API_BASE_URL } from '../shared/services/api';
import type { PerfilUsuario } from '../shared/services/alunoService';

const API_BASE = API_BASE_URL;

export const handlers = [
    // Cadastro com sucesso
    http.post(`${API_BASE}/api/usuarios/alunos`, async ( ) => {
        return HttpResponse.json(
            {
                id: '00000000-0000-0000-0000-000000000001',
                nome: 'Rafael Silva Santos',
                email: 'rafael@uefs.br',
                matricula: '24159805',
                fotoPerfilUrl: 'https://r2.exemplo.com/foto-assinada',
                ativo: false,
            },
            { status: 201 },
        );
    }),

    http.post(`${API_BASE}/api/usuarios/alunos/confirmar-email`, () =>
        new HttpResponse(null, { status: 204 }),
    ),

    http.post(`${API_BASE}/api/usuarios/alunos/reenviar-codigo`, () =>
        new HttpResponse(null, { status: 204 }),
    ),

    // Atualização com sucesso
    http.put(`${API_BASE}/api/usuarios/me`, async ({ params, request } ) => {
        const formData = await request.formData();

        return HttpResponse.json(
            {
                id: String(params.id),
                nome: formData.get('nome'),
                matricula: formData.get('matricula'),
                email: formData.get('email'),
            },
            { status: 200 },
        );
    }),

    // Listagem de turmas do aluno
    http.get(`${API_BASE}/api/me/turmas`, ({ request }) => {
        const url = new URL(request.url);
        const ativa = url.searchParams.get('ativa') === 'true';

        if (ativa) {
            return HttpResponse.json({
                content: [
                    {
                        aluno_id: '00000000-0000-0000-0000-000000000001',
                        turma_id: '1',
                        tutorNome: 'Bianca Santana',
                        nomeTurma: 'Turma A',
                        nomeDisciplina: 'ENGENHARIA DE SOFTWARE',
                        dataIngresso: '2026-03-01',
                        ativa: true,
                        turmaAtiva: true,
                        problemaAtual: 'Problema 1',
                    },
                ],
                totalPages: 1,
                totalElements: 1,
                number: 0,
                size: 100,
            });
        }

        return HttpResponse.json({
            content: [
                {
                    aluno_id: '00000000-0000-0000-0000-000000000001',
                    turma_id: '2',
                    tutorNome: 'Paulo Freire',
                    nomeTurma: 'Turma B',
                    nomeDisciplina: 'MI - ESTRUTURA DE DADOS',
                    dataIngresso: '2025-08-01',
                    ativa: true,
                    turmaAtiva: false,
                    problemaAtual: 'Problema 3',
                },
            ],
            totalPages: 1,
            totalElements: 1,
            number: 0,
            size: 100,
        });
    }),

    http.get(`${API_BASE}/api/sessoes/:sessaoId`, ({ params }) =>
        HttpResponse.json({
            id: String(params.sessaoId),
            problemaId: 'problema-1',
            nomeTurma: 'Turma A',
            dataPlanejada: '2026-03-01',
            status: 'CONCLUIDA',
            autoavaliacao: true,
            avaliacaoPares: true,
        }),
    ),

    http.get(`${API_BASE}/api/sessoes/:sessaoId/avaliacoes/progresso`, () =>
        HttpResponse.json({
            autoavaliacaoHabilitada: false,
            autoavaliacaoAberta: false,
            avaliacaoParesHabilitada: false,
            avaliacaoParesAberta: false,
            alunos: [],
        }),
    ),

    // Ingressar em turma por código
    http.post(`${API_BASE}/api/turmas/inscricao`, async ({ request }) => {
        const body = (await request.json()) as { codigoConvite?: string };
        const codigo = (body?.codigoConvite || 'ABC123').toUpperCase();

        return HttpResponse.json(
            {
                aluno_id: '00000000-0000-0000-0000-000000000001',
                turma_id: '3',
                tutorNome: 'Tutor Responsável',
                nomeTurma: 'Turma Adicionada',
                nomeDisciplina: `NOVA TURMA (${codigo})`,
                dataIngresso: '2026-10-13',
                ativa: true,
                problemaAtual: 'Problema 1',
            },
            { status: 201 },
        );
    }),
];

export const carregaDadosAluno = (
    dados:PerfilUsuario
) =>
    http.get(
        `${API_BASE}/api/usuarios/me`,
        ( ) => HttpResponse.json(dados, {status: 200})
    );

export const erroBackend = (
    mensagem: string,
    status: number,
) =>
    http.post(
        `${API_BASE}/api/usuarios/alunos`,
        ( ) => HttpResponse.json({ erro: mensagem }, { status }),
    );

export const erroAtualizacaoAluno = (
    mensagem: string,
    status = 400,
) =>
    http.put(
        `${API_BASE}/api/usuarios/me`,
        ( ) => HttpResponse.json({ message: mensagem }, { status }),
    );
