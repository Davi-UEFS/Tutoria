import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { alunoService } from './alunoService';

describe('alunoService', () => {
    it('cadastrar envia FormData com todos os campos informados, incluindo foto', async () => {
        const camposRecebidos = new Map<string, FormDataEntryValue>();

        server.use(
            http.post(`${API_BASE_URL}/api/usuarios/alunos`, async ({ request }) => {
                const formData = await request.formData();
                formData.forEach((value, key) => camposRecebidos.set(key, value));
                return HttpResponse.json({ id: 'u1', nome: 'Ana' }, { status: 201 });
            }),
        );

        const foto = new File(['conteudo'], 'avatar.png', { type: 'image/png' });
        const resultado = await alunoService.cadastrar({
            nome: 'Ana Souza',
            email: 'ana@uefs.br',
            senha: '123',
            matricula: '20260001',
            fotoPerfil: foto,
        });

        expect(resultado).toEqual({ id: 'u1', nome: 'Ana' });
        expect(camposRecebidos.get('nome')).toBe('Ana Souza');
        expect(camposRecebidos.get('email')).toBe('ana@uefs.br');
        expect(camposRecebidos.get('senha')).toBe('123');
        expect(camposRecebidos.get('matricula')).toBe('20260001');
        expect(camposRecebidos.has('foto')).toBe(true);
    });

    it('cadastrar omite campos opcionais ausentes no FormData', async () => {
        const chavesRecebidas: string[] = [];

        server.use(
            http.post(`${API_BASE_URL}/api/usuarios/alunos`, async ({ request }) => {
                const formData = await request.formData();
                formData.forEach((_, key) => chavesRecebidas.push(key));
                return HttpResponse.json({ id: 'u2' }, { status: 201 });
            }),
        );

        await alunoService.cadastrar({
            nome: 'João',
            email: 'joao@uefs.br',
            fotoPerfil: null,
        });

        expect(chavesRecebidas).toEqual(['nome', 'email']);
    });

    it('buscarMeuPerfil consulta GET /api/usuarios/me', async () => {
        const perfil = {
            id: 'u1',
            nome: 'Ana',
            email: 'ana@uefs.br',
            matricula: '12345',
            fotoPerfilUrl: null,
            ativo: true,
        };

        server.use(
            http.get(`${API_BASE_URL}/api/usuarios/me`, () => HttpResponse.json(perfil)),
        );

        await expect(alunoService.buscarMeuPerfil()).resolves.toEqual(perfil);
    });

    it('atualizarMeuPerfil envia FormData para PUT /api/usuarios/me com foto opcional', async () => {
        const chavesEnviadas: string[] = [];

        server.use(
            http.put(`${API_BASE_URL}/api/usuarios/me`, async ({ request }) => {
                const formData = await request.formData();
                formData.forEach((_, key) => chavesEnviadas.push(key));
                return HttpResponse.json({
                    id: 'u1',
                    nome: String(formData.get('nome')),
                    email: String(formData.get('email')),
                    matricula: String(formData.get('matricula')),
                    fotoPerfilUrl: 'https://r2/nova.png',
                    ativo: true,
                });
            }),
        );

        const resposta = await alunoService.atualizarMeuPerfil({
            nome: 'Ana Atualizada',
            matricula: '999',
            email: 'ana2@uefs.br',
            fotoPerfil: new File(['img'], 'nova.jpg', { type: 'image/jpeg' }),
        });

        expect(chavesEnviadas).toEqual(['nome', 'matricula', 'email', 'foto']);
        expect(resposta.nome).toBe('Ana Atualizada');
    });

    it('desativarMinhaConta chama DELETE /api/usuarios/me', async () => {
        let chamado = false;

        server.use(
            http.delete(`${API_BASE_URL}/api/usuarios/me`, () => {
                chamado = true;
                return new HttpResponse(null, { status: 204 });
            }),
        );

        await alunoService.desativarMinhaConta();

        expect(chamado).toBe(true);
    });
});
