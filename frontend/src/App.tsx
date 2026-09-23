import { Routes, Route } from "react-router-dom";
import Page from './pages/page';
import { CadastroAluno } from './components/CadastroAluno';


export default function App() {
    return(
        <Routes>
            <Route path="/" element={<Page />} />
            <Route path="/cadastro-aluno" element={<CadastroAluno />} />
        </Routes>
    );
}
