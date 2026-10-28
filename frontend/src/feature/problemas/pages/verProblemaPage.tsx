import ProblemaDetalhes from '../components/ProblemaDetalhes';
import { turmaService } from '../../../shared/services/turmaService';

export const VerProblemaPage = () => <ProblemaDetalhes buscarTurma={turmaService.buscarPorId} />;
