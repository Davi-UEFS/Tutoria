import { Alert, CircularProgress, Container } from '@mui/material';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { useBuscarSessaoPorId } from '../../../shared/hooks/query/useBuscarSessaoPorId';
import AvaliacaoRubricasPage from './AvaliacaoRubricasPage';

export default function EscolhaAvaliacaoPage() {
  const { sessaoId, turmaId } = useParams<{ sessaoId: string; turmaId: string }>();
  const [searchParams] = useSearchParams();
  const contextoAluno = searchParams.toString();
  const sessao = useBuscarSessaoPorId(sessaoId || '');
  if (sessao.isLoading) return <Container sx={{ py: 3 }}><CircularProgress /></Container>;
  if (sessao.isError || !sessao.data) return <Container sx={{ py: 3 }}><Alert severity="error">Não foi possível carregar o modelo de avaliação da sessão.</Alert></Container>;
  return sessao.data.modeloAvaliacao === 'DIRETA'
    ? <Navigate replace to={`/turmas/${turmaId}/sessoes/${sessaoId}/revisao${contextoAluno ? `?${contextoAluno}` : ''}`} />
    : <AvaliacaoRubricasPage />;
}
