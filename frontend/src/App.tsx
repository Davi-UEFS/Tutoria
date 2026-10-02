import { Routes, Route } from "react-router-dom";
import Page from './pages/page';
import CadastroAlunoPage from "./pages/cadastroAlunoPage";
import TutorCreatePage from './pages/TutorCreatePage';
import TutorListPage from './pages/TutorListPage';
import LoginPage from "./pages/loginPage";
import LayoutComponent from './components/LayoutComponent.tsx';
import { EditarAluno } from "./pages/editarAluno.tsx";
import RecuperarSenhaPage from "./pages/RecuperarSenhaPage";
import RedefinirSenhaPage from "./pages/redefinirSenhaPage";
import LandingPage from "./pages/LandingPage/page.tsx";
import ProblemasPage from "./pages/problemasPage";


export default function App() {
    return(
        <Routes>
            <Route path="/home" element={<LandingPage />} />
            <Route path="/" element={<Page />} />
            <Route path={"/login"} element={<LoginPage />} />
            <Route path="/problemas" element={<ProblemasPage />} />
            <Route path="/cadastro" element={<CadastroAlunoPage />} />
            <Route path="/recuperar-senha" element={<RecuperarSenhaPage />} />
            <Route
                path="/redefinir-senha"
                element={<RedefinirSenhaPage />}
            />
            {/*linha para registrar a rota de edição com o parâmetro id */}
            <Route path="/editar/:id" element={<EditarAluno />} />

			<Route element={<LayoutComponent />}>
				<Route path={"/admin/tutores"} element={<TutorListPage />} />
				<Route path={"/admin/tutores/novo"} element={<TutorCreatePage />} />
			</Route>
        </Routes>
    );
}
