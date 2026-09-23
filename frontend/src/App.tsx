import { Routes, Route } from "react-router-dom";
import Page from './pages/page';
import { CadastroAluno } from './components/CadastroAluno';
import CadastroAlunoPage from "./pages/cadastroAlunoPage";


export default function App() {
    return(
        <Routes>
            <Route path="/" element={<Page />} />
            <Route path="/cadastro-aluno" element={<CadastroAluno />} />
            <Route path="/cadastro" element={<CadastroAlunoPage />} />
        </Routes>
    );
}
