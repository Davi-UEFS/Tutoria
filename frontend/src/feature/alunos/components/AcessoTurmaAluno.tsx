import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import { Link as RouterLink, Outlet, useParams } from 'react-router-dom';
import { useMinhasTurmasAluno } from '../../../shared/hooks/query/useMinhasTurmasAluno';

export default function AcessoTurmaAluno() {
    const { turmaId, sessaoId } = useParams<{ turmaId: string; sessaoId: string }>();
    const { data: inscricoes, isLoading, error, refetch } = useMinhasTurmasAluno(true);

    if (isLoading) {
        return (
            <Stack alignItems="center" sx={{ py: 6 }}>
                <CircularProgress aria-label="Verificando acesso à turma" />
            </Stack>
        );
    }

    const inscricao = inscricoes?.find(item => item.turma_id === turmaId);
    const mensagem = error
        ? 'Não foi possível verificar seu acesso à turma. Tente novamente.'
        : inscricao?.dataExpulsao
            ? 'Você foi expulso desta turma. Não é possível visualizá-la.'
            : !inscricao
                ? 'Turma não encontrada.'
                : !inscricao.ativa
                    ? 'Você saiu desta turma. Não é possível visualizá-la.'
                    : null;

    if (mensagem) {
        return (
            <Stack spacing={2} sx={{ maxWidth: 600, mx: 'auto', p: 3 }}>
                <Alert severity={error || !inscricao ? 'error' : 'warning'}>{mensagem}</Alert>
                {error && <Button onClick={() => void refetch()}>Tentar novamente</Button>}
                <Button component={RouterLink} to="/aluno/turmas">Voltar para Minhas Turmas</Button>
            </Stack>
        );
    }

    const turmaEncerrada = inscricao?.turmaAtiva === false;
    if (turmaEncerrada && sessaoId) {
        return (
            <Stack spacing={2} sx={{ maxWidth: 600, mx: 'auto', p: 3 }}>
                <Alert severity="info">
                    Esta turma foi encerrada pelo tutor. Não é possível enviar ou alterar avaliações.
                </Alert>
                <Button component={RouterLink} to={`/aluno/turmas/${turmaId}/sessoes`}>
                    Voltar para Sessões
                </Button>
            </Stack>
        );
    }

    return (
        <Box>
            {turmaEncerrada && (
                <Alert severity="info" sx={{ m: 2 }}>
                    Esta turma foi encerrada pelo tutor. Os dados estão disponíveis apenas para consulta.
                </Alert>
            )}
            <Outlet />
        </Box>
    );
}
