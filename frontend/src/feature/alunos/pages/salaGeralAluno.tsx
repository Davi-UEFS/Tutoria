import { useParams } from "react-router-dom";
import { useSalaGeralAluno } from "../hooks/useSalaGeralAluno.ts";
import {
    Alert,
    Snackbar,
} from "@mui/material";
import { useState } from "react";
import '../../turmas/pages/SalaGeralPage.css';
import { IconGraduationCap } from "../../turmas/components/icons.tsx";
import { TurmaNavegacao } from "../components/TurmaNavegacaoAluno.tsx";

export default function SalaGeralAluno() {
    const { turmaId } = useParams<{ turmaId: string }>();
    const { data, loading, erro } = useSalaGeralAluno(turmaId);
    const [erroAcao, setErroAcao] = useState('');

    return (
        <div className="sala">
            <div className="sala__conteudo">
                {loading && (
                    <p className="sala__estado" role="status">
                        Carregando sala…
                    </p>
                )}
                {erro && !loading && (
                    <p className="sala__estado sala__estado--erro" role="alert">
                        {erro}
                    </p>
                )}

                {data && !loading && (
                    <>
                        {/* //////////////////////////////
                        //////////// HEADER //////////////
                        //////////////////////////////////*/}
                        <TurmaNavegacao turmaId={turmaId} nomeTurma={data.turma.nome} />

                        {/* ////////////////////////////////////////
                        /////////////SUMARIO/ INFORMACOES DA SALA///
                        ////////////////////////////////////////////*/}
                        <section className="banner" aria-label="Resumo da turma">
                            <div className="banner__turma">
                                <span className="banner__semestre">Semestre · {data.turma.semestre}</span>
                                <div className="banner__nome">
                                    <IconGraduationCap width={22} height={22} />
                                    {data.turma.nome}
                                </div>
                            </div>

                            <div className="banner__direita">
                                <span className={data.turma.ativa ? 'banner__status' : 'banner__status banner__status--inativa'}>
                                    {data.turma.ativa ? 'Ativa' : 'Inativa'}
                                </span>
                            </div>
                        </section>


                        {/* 
                        <section className="sala__placeholder" aria-label="Conteúdo futuro da sala">
                            <h2 className="sala__placeholder-titulo">Conteúdo da turma</h2>
                            <p className="sala__placeholder-texto">
                                Indicadores, gráficos de evolução e distribuição de desempenho serão adicionados posteriormente.
                            </p>
                        </section>*/}

                        <Snackbar open={Boolean(erroAcao)} autoHideDuration={6000} onClose={() => setErroAcao('')}>
                            <Alert severity="error" onClose={() => setErroAcao('')}>{erroAcao}</Alert>
                        </Snackbar>
                    </>
                )}
            </div>
        </div>
    );
}