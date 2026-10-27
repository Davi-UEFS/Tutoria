import ProblemaDetalhes from '../components/ProblemaDetalhes';
import { turmaService } from '../services/turmaService';

export const VerProblemaPage = () => <ProblemaDetalhes buscarTurma={turmaService.buscarPorId} />;
