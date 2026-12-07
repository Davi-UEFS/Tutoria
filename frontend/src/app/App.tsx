import { Routes, Route, Navigate } from "react-router-dom";
import { Typography } from '@mui/material';
import CadastroAlunoPage from "../feature/alunos/pages/cadastroAlunoPage.tsx";
import TutorCreatePage from '../feature/tutores/pages/TutorCreatePage.tsx';
import TutorListPage from '../feature/tutores/pages/TutorListPage.tsx';
import LoginPage from "../feature/auth/pages/loginPage.tsx";
import LayoutComponent from '../shared/components/LayoutComponent.tsx';
import { EditarAluno } from "../feature/alunos/pages/editarAluno.tsx";
import RecuperarSenhaPage from "../feature/auth/pages/RecuperarSenhaPage.tsx";
import RedefinirSenhaPage from "../feature/auth/pages/redefinirSenhaPage.tsx";
import LandingPage from "../feature/landing/LandingPage/page.tsx";
import HomeAlunoPage from "../feature/alunos/pages/homeAluno.tsx";
import ProblemasPage from "../feature/problemas/pages/problemasPage.tsx";
import { VerProblemaPage } from "../feature/problemas/pages/verProblemaPage.tsx";
import SessoesPage from "../feature/sessoes/pages/sessoesPage.tsx";

{/*Páginas Relacionados com o Modelo Estrutural (Admin)*/ }
import ModeloListPage from '../feature/modelos/pages/ModeloListPage.tsx';
import ModeloCreatePage from '../feature/modelos/pages/ModeloCreatePage.tsx';
import ModeloEditPage from '../feature/modelos/pages/ModeloEditPage.tsx';

import SalaGeralPage from "../feature/turmas/pages/SalaGeralPage.tsx";
import TurmaAlunosPage from "../feature/turmas/pages/TurmaAlunosPage.tsx";
import { HomeTutorPage } from "../feature/turmas/pages/HomeTutorPage.tsx";
import LayoutComponentLogado from "../shared/components/LayoutComponentLogado.tsx";
import { CriarTurmaPage } from "../feature/turmas/pages/CriarTurmaPage.tsx";
import { UnauthorizedPage } from "../shared/pages/UnauthorizedPage.tsx";
import { ProtectedRoute } from "../shared/components/ProtectedRoute.tsx";
import { PerfilPage } from "../feature/users/pages/PerfilPage.tsx";
import { ChamadaPage } from "../feature/chamada/pages/ChamadaPage.tsx";
import AvaliacaoPage from "../feature/avaliacao/pages/EscolhaAvaliacaoPage.tsx";
import RevisaoNotasSessaoPage from "../feature/avaliacao/pages/RevisaoNotasSessaoPage.tsx";

import SalaGeralAluno from "../feature/alunos/pages/salaGeralAluno.tsx"
import SalaProblemasAluno from "../feature/alunos/pages/problemasPageAluno.tsx"
import { SalaVerProblemaAluno } from "../feature/alunos/pages/verProblemaPageAluno.tsx"
import SalaSessoesPageAluno from "../feature/alunos/pages/sessoesPageAluno.tsx"
import ListarTurmaPageAluno from "../feature/alunos/pages/listarTurmaPage.tsx"
import AutoavaliacaoPage from "../feature/alunos/pages/autoavaliacaoPage.tsx";
import DesempenhoAlunoPage from '../feature/alunos/pages/DesempenhoAlunoPage';
import AcessoTurmaAluno from '../feature/alunos/components/AcessoTurmaAluno';

import TermosDeUsoPage from "../feature/termos/pages/TermosDeUsoPage";

export default function App() {
    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/chamada" element={<ChamadaPage />} />
            <Route path="/chamada/:sessaoId" element={<ChamadaPage />} />


            <Route path="/login" element={<LoginPage />} />
            <Route path="/termos-de-uso" element={<TermosDeUsoPage />} />
            <Route path="/cadastro" element={<CadastroAlunoPage />} />
            <Route path="/recuperar-senha" element={<RecuperarSenhaPage />} />
            <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />


            {/*Páginas Relacionados com o Admin*/}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route element={<LayoutComponent />}>
                    {/*Páginas Relacionados com o Tutor (Admin)*/}
                    <Route path={"/admin/tutores"} element={<TutorListPage />} />
                    <Route path={"/admin/tutores/novo"} element={<TutorCreatePage />} />


                    {/*Páginas Relacionados com o Modelo Estrutural (Admin)*/}
                    <Route path="/admin/modelos" element={<ModeloListPage />} />
                    <Route path="/admin/modelos/novo" element={<ModeloCreatePage />} />
                    <Route path="/admin/modelos/editar/:id" element={<ModeloEditPage />} />
                </Route>
            </Route>


            {/*Páginas Logadas*/}
            <Route element={<LayoutComponentLogado />}>


                {/*Redireciona /home para /aluno/turmas e define rotas aluno*/}
                <Route element={<ProtectedRoute allowedRoles={['aluno']} />}>
                    <Route path="/home" element={<Navigate to="/aluno/turmas" replace />} />
                    <Route path="/aluno/turmas" element={<HomeAlunoPage />} />
                    <Route element={<AcessoTurmaAluno />}>
                        <Route path="/aluno/turmas/:turmaId" element={<SalaGeralAluno />} />
                        <Route path="/aluno/turmas/:turmaId/problemas" element={< SalaProblemasAluno />} />
                        <Route path="/aluno/turmas/:turmaId/problemas/:id" element={< SalaVerProblemaAluno />} />
                        <Route path="/aluno/turmas/:turmaId/sessoes" element={< SalaSessoesPageAluno />} />
                        <Route path="/aluno/turmas/:turmaId/integrantes" element={< ListarTurmaPageAluno />} />
                        <Route path="/aluno/turmas/:turmaId/sessoes/:sessaoId/avaliar" element={<AutoavaliacaoPage />} />
                    </Route>
                    <Route path="/aluno/desempenho" element={<DesempenhoAlunoPage />} />
                    <Route path="/aluno/notificacoes" element={<HomeAlunoPage />} />
                    <Route path="/entrar/:codigo" element={<HomeAlunoPage />} />
                </Route>

                {/*Páginas Relacionados com o Perfil do Usuário*/}
                <Route element={<ProtectedRoute allowedRoles={['tutor', 'aluno']} />}>
                    {/*Páginas Relacionados com o Perfil do Usuário e suas funcionalidades */}
                    <Route path="/perfil" element={<PerfilPage />} />
                    <Route path="/editar" element={<EditarAluno />} />

                </Route>



                {/*Páginas Relacionados com o Home do Tutor (Tutor)*/}
                <Route element={<ProtectedRoute allowedRoles={['tutor']} />}>
                    <Route path="/home-tutor" element={<Navigate to="/professor/turmas" replace />} />
                    <Route path="/professor/turmas" element={<HomeTutorPage />} />
                    <Route path="/turmas/criar" element={<CriarTurmaPage />} />
                    <Route path="/turmas/:turmaId/editar" element={<CriarTurmaPage />} />
                    <Route path="/turmas/:turmaId/sessoes" element={<SessoesPage />} />
                    <Route path="/turmas/:turmaId/sessao-atual" element={<ChamadaPage />} />
                    <Route path="/turmas/:turmaId/sessoes/:sessaoId/chamada" element={<ChamadaPage />} />
                    <Route path="/turmas/:turmaId/sessoes/:sessaoId/avaliacao" element={<AvaliacaoPage />} />
                    <Route path="/turmas/:turmaId/sessoes/:sessaoId/revisao" element={<RevisaoNotasSessaoPage />} />
                    <Route path="/turmas/:turmaId/turma/alunos/:alunoId" element={<TurmaAlunosPage />} />
                    <Route path="/turmas/:turmaId/turma" element={<TurmaAlunosPage />} />
                    <Route path="/turmas/:turmaId" element={<SalaGeralPage />} />
                    <Route path="/professor/notificacoes" element={
                        <Typography sx={{ p: 3 }}>
                            Aqui vai ser a aba de notificações.
                        </Typography>
                    } />
                    <Route path="/modelos" element={
                        <Typography sx={{ p: 3 }}>
                            Aqui vai ser a aba de modelos.
                        </Typography>
                    } />
                    <Route path="/turmas/:turmaId/problemas" element={<ProblemasPage />} />
                    <Route path="/turmas/:turmaId/problemas/:id" element={<VerProblemaPage />} />
                </Route>
            </Route>


            {/* Página de acesso não autorizado */}
            <Route path="/nao-autorizado" element={<UnauthorizedPage />} />
        </Routes>
    );
}
