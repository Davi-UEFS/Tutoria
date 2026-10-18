import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  CircularProgress,
  Snackbar,
  Alert,
  Stack,
} from '@mui/material';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import SaveIcon from '@mui/icons-material/Save';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SessaoTabs } from '../components/SessaoTabs';
import { AlunoChamadaCard, type AlunoChamada } from '../components/AlunoChamadaCard';
import {
  chamadaService,
  type Papel,
  type RegistrarChamadaPayload,
} from '../services/chamadaService';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import type { AvaliacaoNavigationState } from '../../avaliacao/types';

export const ChamadaPage: React.FC = () => {
  const navigate = useNavigate();
  const { sessaoId: paramSessaoId } = useParams<{ sessaoId?: string; turmaId?: string }>();
  const [searchParams] = useSearchParams();

  // Permite obter o sessaoId tanto por /chamada/:sessaoId quanto por query param ?sessaoId=...
  const sessaoId = paramSessaoId || searchParams.get('sessaoId') || '';

  const [tabValue, setTabValue] = useState(2);
  const [alunos, setAlunos] = useState<AlunoChamada[]>([]);
  const [papeis, setPapeis] = useState<Papel[]>([]);
  const [nomeTurma, setNomeTurma] = useState<string>('');
  const [dataHoraFormatada, setDataHoraFormatada] = useState<string>('');
  const [sessaoContexto, setSessaoContexto] = useState<{
    dataPlanejada: string;
    horarioChamadaRealizada: string | null;
  } | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [salvando, setSalvando] = useState<boolean>(false);

  // Snackbar de feedback
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const converterCargoParaPapelId = useCallback(
    (cargo: AlunoChamada['cargo']): string | null => {
      if (cargo === 'Coordenador(a)') {
        return papeis.find((p) => p.nome.toLowerCase().includes('coordenador'))?.id || null;
      }
      if (cargo === 'Sec. de Mesa') {
        return papeis.find((p) => p.nome.toLowerCase().includes('mesa'))?.id || null;
      }
      if (cargo === 'Sec. de Quadro') {
        return papeis.find((p) => p.nome.toLowerCase().includes('quadro'))?.id || null;
      }
      return null;
    },
    [papeis]
  );

  // Carrega os dados reais do backend
  useEffect(() => {
    const carregarDados = async () => {
      setLoading(true);
      try {
        // 1. Busca os papéis disponíveis no backend
        const listaPapeis = await chamadaService.listarPapeis();
        setPapeis(listaPapeis);

        // 2. Se houver sessaoId, busca a chamada da sessão
        if (sessaoId) {
          const dadosChamada = await chamadaService.obterChamada(sessaoId);
          setNomeTurma(dadosChamada.nomeTurma);
          setSessaoContexto({
            dataPlanejada: dadosChamada.dataPlanejada,
            horarioChamadaRealizada: dadosChamada.horarioChamadaRealizada ?? null,
          });

          // Formatação de data da sessão
          const dataSessao = new Date(dadosChamada.dataPlanejada);
          const dataFormatada = dataSessao.toLocaleDateString('pt-BR');
          setDataHoraFormatada(
            dadosChamada.horarioChamadaRealizada
              ? `${dataFormatada} · ${new Date(dadosChamada.horarioChamadaRealizada).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
              : `${dataFormatada} · Chamada não registrada`
          );

          // Mapeia as participações retornadas para o formato do AlunoChamadaCard
          const alunosMapeados: AlunoChamada[] = dadosChamada.participacoes.map((item) => {
            const papelEncontrado = listaPapeis.find((p) => p.id === item.papelId);
            let cargo: AlunoChamada['cargo'] = 'Nenhum';
            if (papelEncontrado) {
              const nome = papelEncontrado.nome.toLowerCase();
              if (nome.includes('coordenador')) cargo = 'Coordenador(a)';
              else if (nome.includes('mesa')) cargo = 'Sec. de Mesa';
              else if (nome.includes('quadro')) cargo = 'Sec. de Quadro';
            }

            return {
              id: item.alunoId,
              nome: item.nome,
              fotoUrl: item.fotoPerfilUrl || undefined,
              presente: item.presente,
              cargo,
              tags: item.observacaoIndividual
                ? item.observacaoIndividual.split(',').map((t) => t.trim()).filter(Boolean)
                : [],
            };
          });

          setAlunos(alunosMapeados);
        }
      } catch (error) {
        console.error('Erro ao carregar dados da chamada:', error);
        setSnackbar({
          open: true,
          message: 'Não foi possível carregar os dados da sessão do backend.',
          severity: 'error',
        });
      } finally {
        setLoading(false);
      }
    };

    carregarDados();
  }, [sessaoId]);

  const handleUpdateAluno = (alunoAtualizado: AlunoChamada) => {
    setAlunos((prev) => prev.map((a) => (a.id === alunoAtualizado.id ? alunoAtualizado : a)));
  };

  // Salva a chamada no backend
  const handleSalvarChamada = async (): Promise<boolean> => {
    if (!sessaoId) {
      setSnackbar({
        open: true,
        message: 'Nenhuma sessão informada na rota (ex: /chamada/:sessaoId).',
        severity: 'info',
      });
      return false;
    }

    setSalvando(true);
    try {
      const payload: RegistrarChamadaPayload = {
        sessaoId,
        participacoes: alunos.map((aluno) => ({
          alunoId: aluno.id,
          presente: aluno.presente,
          papelId: converterCargoParaPapelId(aluno.cargo),
          observacaoIndividual: aluno.tags.length > 0 ? aluno.tags.join(', ') : null,
        })),
      };

      await chamadaService.salvarChamada(payload);

      setSnackbar({
        open: true,
        message: 'Chamada registrada com sucesso no backend!',
        severity: 'success',
      });
      return true;
    } catch (error: any) {
      console.error('Erro ao salvar chamada:', error);
      const mensagemErro =
        error?.response?.data?.message ||
        error?.response?.data ||
        'Erro ao salvar chamada no servidor.';
      setSnackbar({
        open: true,
        message: typeof mensagemErro === 'string' ? mensagemErro : 'Erro ao salvar chamada.',
        severity: 'error',
      });
      return false;
    } finally {
      setSalvando(false);
    }
  };

  // Iniciar avaliação: salva a presença antes e navega
  const handleIniciarAvaliacao = async () => {
    if (!sessaoId) {
      setSnackbar({
        open: true,
        message: 'Inicie a avaliação a partir de uma sessão identificada.',
        severity: 'info',
      });
      return;
    }

    const salvou = await handleSalvarChamada();
    if (salvou) {
      const estadoAvaliacao: AvaliacaoNavigationState = {
        turmaNome: nomeTurma,
        dataPlanejada: sessaoContexto?.dataPlanejada,
        horarioChamadaRealizada: sessaoContexto?.horarioChamadaRealizada,
        alunos: alunos.map((aluno) => ({
          id: aluno.id,
          nome: aluno.nome,
          fotoUrl: aluno.fotoUrl,
          presente: aluno.presente,
          cargo: aluno.cargo === 'Nenhum' ? '' : aluno.cargo,
          tags: aluno.tags,
        })),
      };
      navigate('/avaliacao', { state: estadoAvaliacao });
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      {/* Cabeçalho da Sala */}
    
      <AppScreenHeader
        title={nomeTurma}
        onBack={() => navigate(-1)}
        sx={{
          py: 0,
          ml: 0,
          bgcolor: 'transparent',
          '& .MuiTypography-root': {
            fontSize: { xs: 20, sm: 24 },
            fontWeight: 700,
            lineHeight: 1.2,
          },
        }}
      />

      {/* Abas da Sala */}
      <SessaoTabs value={tabValue} onChange={(_, val) => setTabValue(val)} />

      {/* Seção Principal da Sessão Atual */}
      {tabValue === 2 && (
        <Box>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#0066B3' }}>
                Sessão de Tutoria
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {dataHoraFormatada}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5} alignItems="center">
              {/* Botão de Salvar Chamada */}
              <Button
                variant="outlined"
                startIcon={salvando ? <CircularProgress size={18} /> : <SaveIcon />}
                onClick={handleSalvarChamada}
                disabled={salvando || loading}
                sx={{
                  borderColor: '#0066B3',
                  color: '#0066B3',
                  textTransform: 'none',
                  fontWeight: 700,
                  borderRadius: 2.5,
                  px: 2.5,
                  py: 1.2,
                  '&:hover': {
                    borderColor: '#004C87',
                    backgroundColor: '#F0F7FF',
                  },
                }}
              >
                {salvando ? 'Salvando...' : 'Salvar chamada'}
              </Button>

              {/* Botão de Iniciar Avaliação */}
              <Button
                variant="contained"
                startIcon={<AssignmentTurnedInIcon />}
                onClick={handleIniciarAvaliacao}
                disabled={salvando || loading}
                sx={{
                  backgroundColor: '#FF5722',
                  textTransform: 'none',
                  fontWeight: 700,
                  borderRadius: 2.5,
                  px: 2.5,
                  py: 1.2,
                  boxShadow: 'none',
                  '&:hover': {
                    backgroundColor: '#E64A19',
                    boxShadow: 'none',
                  },
                }}
              >
                Iniciar avaliação
              </Button>
            </Stack>
          </Box>

          {/* Loading Indicator */}
          {loading ? (
            <Box display="flex" justifyContent="center" py={6}>
              <CircularProgress sx={{ color: '#0066B3' }} />
            </Box>
          ) : (
            /* Lista de Alunos na Chamada */
            alunos.length > 0 ? (
              alunos.map((aluno) => (
                <AlunoChamadaCard
                  key={aluno.id}
                  aluno={aluno}
                  cargosIndisponiveis={alunos
                    .filter((outroAluno) => outroAluno.id !== aluno.id)
                    .map((outroAluno) => outroAluno.cargo)}
                  onUpdateAluno={handleUpdateAluno}
                />
              ))
            ) : (
              <Alert severity="info">
                Os alunos aparecerão aqui quando a chamada for aberta a partir de uma sessão.
              </Alert>
            )
          )}
        </Box>
      )}

      {/* Snackbar de Alertas e Notificações */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          sx={{ borderRadius: 2 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};