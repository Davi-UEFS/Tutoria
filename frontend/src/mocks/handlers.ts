import { http, HttpResponse } from 'msw';
import { API_BASE_URL } from '../shared/services/api';
import type {PerfilUsuario} from '../feature/alunos/services/alunoService.ts'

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
                ativo: true,
            },
            { status: 201 },
        );
    }),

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
