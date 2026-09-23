import { Routes, Route } from "react-router-dom";
import Page from './pages/page';
import { CadastroAluno } from './components/CadastroAluno';
import CadastroAlunoPage from "./pages/cadastroAlunoPage";
import Page from './pages/page';
import TutorCreatePage from './pages/TutorCreatePage';
import TutorListPage from './pages/TutorListPage';
import LayoutComponent from './components/LayoutComponent.tsx';

import { Routes, Route } from "react-router-dom";

export default function App() {
    return(
        <Routes>
            <Route path="/" element={<Page />} />
            <Route path="/cadastro-aluno" element={<CadastroAluno />} />
            <Route path="/cadastro" element={<CadastroAlunoPage />} />

			<Route element={<LayoutComponent />}>
				<Route path={"/admin/tutores"} element={<TutorListPage />} />
				<Route path={"/admin/tutores/novo"} element={<TutorCreatePage />} />
			</Route>
        </Routes>
    );
}
