import { useEffect, useState, useCallback } from 'react';
import { Box, Stack, Typography, Alert, CircularProgress } from '@mui/material';
import { useParams, NavLink } from 'react-router-dom';
import { inscricaoService } from '../../../shared/services/inscricaoService.ts';
import { turmaService } from '../../../shared/services/turmaService';
import '../../turmas/pages/SalaGeralPage.css';
import { ABAS } from "../types";
import AlunoCard from '../../../shared/components/AlunoCard.tsx';
import { type AlunoTurmaResponse } from '../../../shared/services/inscricaoService.ts';

export default function ListarTurmaPageAluno() {
    const { turmaId } = useParams<{ turmaId: string }>();
    const base = `/aluno/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState<string>('');
    const [alunos, setAlunos] = useState<AlunoTurmaResponse[]>([]);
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
                fotoPerfilUrl: a.fotoPerfilUrl || '',
                matricula: a.matricula,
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

                <Stack sx={{ maxWidth: '100%', alignItems: 'center', justifyContent: "center", margin: "0 auto", mt: 4 }}>

                    {erro && (
                        <Alert severity="error" sx={{ width: '100%', mb: 2 }}>{erro}</Alert>
                    )}

                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "#7c8a9c" }} />
                        </Box>
                    ) : (
                        <Box sx={{ width: '100%', alignItems: "center", justifyContent: "center" }}>
                            <Stack
                                direction={{ xs: 'column', sm: 'row' }}
                                alignItems={{ xs: 'stretch', sm: 'center' }}
                                justifyContent="space-between"
                                gap={2}
                                sx={{ mb: 2 }}
                            >
                                <Typography
                                    variant="subtitle2"
                                    sx={{
                                        display: 'inline-flex',
                                        alignSelf: { xs: 'flex-start', sm: 'center' },
                                        px: 1.5,
                                        py: 0.75,
                                        borderRadius: 1,
                                        bgcolor: '#E8F4FC',
                                        color: 'primary.main',
                                        fontWeight: 700,
                                    }}
                                >
                                    {alunos.length} {alunos.length === 1 ? 'ALUNO' : 'ALUNOS'}
                                </Typography>
                            </Stack>

                            {alunos.length === 0 ? (
                                <Alert severity="info">Nenhum aluno está inscrito nesta turma.</Alert>
                            ) : (
                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                                        gap: 2,
                                    }}
                                >
                                    {alunos.map((aluno) => (
                                        <AlunoCard
                                            key={aluno.id}
                                            aluno={aluno}
                                        />
                                    ))}
                                </Box>
                            )}
                        </Box>
                    )}
                </Stack>
            </div>
        </div>
    );
}