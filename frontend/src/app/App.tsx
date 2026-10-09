import { Routes, Route } from "react-router-dom";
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

{/*Páginas Relacionados com o Modelo Estrutural (Admin)*/ }
import ModeloListPage from '../feature/modelos/pages/ModeloListPage.tsx';
import ModeloCreatePage from '../feature/modelos/pages/ModeloCreatePage.tsx';
import ModeloEditPage from '../feature/modelos/pages/ModeloEditPage.tsx';
import path from "path";
import { HomeTutorPage } from "../feature/turmas/pages/HomeTutorPage.tsx";
import LayoutComponentLogado from "../shared/components/LayoutComponentLogado.tsx";


export default function App() {
    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<HomeAlunoPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/cadastro" element={<CadastroAlunoPage />} />
            <Route path="/recuperar-senha" element={<RecuperarSenhaPage />} />
            <Route
                path="/redefinir-senha"
                element={<RedefinirSenhaPage />}
            />
            {/*linha para registrar a rota de edição com o parâmetro id */}
            <Route path="/editar" element={<EditarAluno />} />

            <Route element={<LayoutComponent />}>
                {/*Páginas Relacionados com o Tutor (Admin)*/}
                <Route path={"/admin/tutores"} element={<TutorListPage />} />
                <Route path={"/admin/tutores/novo"} element={<TutorCreatePage />} />


                {/*Páginas Relacionados com o Modelo Estrutural (Admin)*/}
                <Route path="/admin/modelos" element={<ModeloListPage />} />
                <Route path="/admin/modelos/novo" element={<ModeloCreatePage />} />
                <Route path="/admin/modelos/editar/:id" element={<ModeloEditPage />} />
            </Route>

            <Route element={<LayoutComponentLogado />}>
                {/*Páginas Relacionados com o Home do Tutor (Tutor)*/}
                <Route path="/home-tutor" element={<HomeTutorPage />} />
            </Route>
        </Routes>
    );
}
