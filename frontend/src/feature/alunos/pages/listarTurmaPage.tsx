import { useEffect, useState, useCallback } from 'react';
import { Box, Stack, Typography, Alert, CircularProgress } from '@mui/material';
import { useParams, NavLink } from 'react-router-dom';

import { SessaoAlunoCard, type Aluno } from '../../sessoes/components/SessaoAlunoCard';
import { inscricaoService } from '../../../shared/services/inscricaoService.ts';
import { turmaService } from '../../../shared/services/turmaService';
import '../../turmas/pages/SalaGeralPage.css';

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Turma', caminho: '/integrantes' },
];

export default function ListarTurmaPageAluno() {
    const { turmaId } = useParams<{ turmaId: string }>();
    const base = `/aluno/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState<string>('');
    const [alunos, setAlunos] = useState<Aluno[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState<string | null>(null);

    const carregarDados = useCallback(async () => {
        if (!turmaId || turmaId === "undefined") {
            setErro('Não foi possível identificar a turma.');
            setCarregando(false);
            return;
        }

        try {
            setCarregando(true);
            setErro(null);

            // Busca apenas o que é necessário para esta tela: Turma e Alunos
            const [listaAlunos, turmaData] = await Promise.all([
                inscricaoService.listarAlunosDaTurma(turmaId),
                turmaService.buscarPorId(turmaId)
            ]);

            const alunosFormatados = listaAlunos.content.map(a => ({
                id: a.id,
                nome: a.nome,
                fotoUrl: a.fotoPerfilUrl || ''
            }));

            setAlunos(alunosFormatados);
            setNomeTurma(turmaData.nome);

        } catch (error) {
            setErro(error instanceof Error ? error.message : 'Não foi possível carregar os alunos da turma.');
        } finally {
            setCarregando(false);
        }
    }, [turmaId]);

    useEffect(() => {
        carregarDados();
    }, [carregarDados]);

    return (
        <div className="sala">
            <div className="sala__conteudo">

                <div className="titulo-linha">
                    <h1 className="titulo-linha__nome">{nomeTurma || "Carregando..."}</h1>
                    <nav className="abas" aria-label="Seções da turma">
                        {ABAS.map((aba) => (
                            <NavLink
                                key={aba.rotulo}
                                to={`${base}${aba.caminho}`}
                                end
                                className={aba.caminho === '/integrantes' ? 'aba aba--ativa' : 'aba'}
                            >
                                {aba.rotulo}
                            </NavLink>
                        ))}
                    </nav>
                </div>

                <Stack sx={{ maxWidth: '450px', alignItems: 'center', justifyContent: "center", margin: "0 auto", mt: 4 }}>

                    {erro && (
                        <Alert severity="error" sx={{ width: '100%', mb: 2 }}>{erro}</Alert>
                    )}

                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "#7c8a9c" }} />
                        </Box>
                    ) : (
                        <Box sx={{ width: '100%', alignItems: "center", justifyContent: "center" }}>
                            <Stack spacing={2} sx={{ width: "100%", alignItems: "center" }}>
                                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: '14px', mb: 2 }}>
                                    Alunos da Turma
                                </Typography>

                                {alunos.length > 0 ? (
                                    <Box sx={{
                                        display: 'grid',
                                        gridTemplateColumns: { xs: '1fr', md: 'auto auto' },
                                        justifyContent: 'center',
                                        justifyItems: 'center',
                                        gap: 3,
                                        width: '100%'
                                    }}>
                                        {alunos.map(aluno => (
                                            <SessaoAlunoCard key={aluno.id} aluno={aluno} />
                                        ))}
                                    </Box>
                                ) : (
                                    <Typography sx={{ color: 'text.secondary', fontSize: '14px', textAlign: 'center' }}>
                                        Nenhum aluno encontrado para esta turma.
                                    </Typography>
                                )}
                            </Stack>
                        </Box>
                    )}
                </Stack>
            </div>
        </div>
    );
}