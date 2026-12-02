import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Button, Card, CardContent, CircularProgress,
  Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, Stack, Typography,
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import {
  buscarModeloPorId,
  excluirModelo,
  type Modelo,
} from '../../../shared/services/modeloService';

interface ModeloCardProps {
  modelo: Modelo;
  onDeleted: (id: string) => void;
}

export const ModeloCardComponent = ({
  modelo, onDeleted,
}: ModeloCardProps) => {
  const navigate = useNavigate();
  const [janela, setJanela] = useState<'ver' | 'excluir' | null>(null);
  const [detalhes, setDetalhes] = useState<Modelo | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  const quantidade =
    modelo.quantidadeCriterios ?? modelo.criterios?.length ?? 0;

  async function visualizar() {
    setJanela('ver');
    setDetalhes(null);
    setErro('');
    setOcupado(true);

    try {
      setDetalhes(await buscarModeloPorId(modelo.id));
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar o modelo.',
      );
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarExclusao() {
    setOcupado(true);
    setErro('');

    try {
      await excluirModelo(modelo.id);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível excluir o modelo.',
      );
      setOcupado(false);
      return;
    }

    setOcupado(false);
    setJanela(null);
    onDeleted(modelo.id);
  }

  function fechar() {
    if (!ocupado) setJanela(null);
  }

  return (
    <>
      <Card
        variant="outlined"
        sx={{
          borderRadius: '18px',
          borderColor: 'var(--tutoria-borda, #CBD5E1)',
          bgcolor: 'var(--tutoria-painel, #FFFFFF)',
          boxShadow: 'none',
        }}
      >
        <CardContent
          sx={{
            p: 2,
            '&:last-child': { pb: 1.5 },
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Stack
            spacing={0.25}
            sx={{ overflowWrap: 'anywhere' }}
          >
            <Typography sx={{ color: 'var(--tutoria-link, #005FCC)', fontSize: 14 }}>
              {modelo.codigoDisciplina}
            </Typography>
            <Typography
              sx={{
                color: 'var(--tutoria-link, #005FCC)',
                fontWeight: 800,
                fontSize: 20,
              }}
            >
              {modelo.nome}
            </Typography>
            <Typography sx={{ color: 'var(--tutoria-texto-secundario, #526175)', fontSize: 18 }}>
              {quantidade}{' '}
              {quantidade === 1
                ? 'critério cadastrado'
                : 'critérios cadastrados'}
            </Typography>
          </Stack>

          <Divider sx={{ my: 1.5, borderColor: 'var(--tutoria-borda, #CBD5E1)' }} />

          <Stack
            direction="row"
            useFlexGap
            spacing={1.5}
            sx={{
              justifyContent: 'flex-end',
              flexWrap: 'wrap',
              '& .MuiButton-root': {
                minWidth: 0,
                borderRadius: '8px',
                textTransform: 'none',
                fontSize: 14,
                px: 1,
                py: 0.5,
                '& .MuiButton-startIcon': {
                  marginLeft: 0,
                  marginRight: '4px',
                },
                '& .MuiButton-startIcon > *:nth-of-type(1)': {
                  fontSize: 18,
                },
              },
            }}
          >
            <Button
              variant="outlined"
              startIcon={<VisibilityOutlinedIcon />}
              onClick={visualizar}
              sx={{ color: 'var(--tutoria-texto-secundario, #526175)', borderColor: '#526175' }}
            >
              Ver
            </Button>
            <Button
              variant="outlined"
              startIcon={<EditOutlinedIcon />}
              onClick={() =>
                navigate(`/admin/modelos/editar/${modelo.id}`)
              }
              sx={{ color: 'var(--tutoria-link, #005FCC)', borderColor: 'var(--tutoria-link, #005FCC)' }}
            >
              Editar
            </Button>
            <Button
              variant="outlined"
              startIcon={<DeleteOutlineIcon />}
              onClick={() => {
                setErro('');
                setJanela('excluir');
              }}
              sx={{ color: 'var(--tutoria-texto-erro, #E00016)', borderColor: 'var(--tutoria-texto-erro, #E00016)' }}
            >
              Excluir
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Dialog
        open={janela !== null}
        onClose={fechar}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {janela === 'ver' ? 'Visualizar modelo' : 'Excluir modelo'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            {erro && <Alert severity="error">{erro}</Alert>}
            {ocupado && <CircularProgress size={24} />}

            {janela === 'excluir' && (
              <Typography>
                Deseja excluir o modelo “{modelo.nome}”?
                Esta ação remove o registro.
              </Typography>
            )}

            {janela === 'ver' && detalhes && (
              <>
                <Typography color="primary">
                  {detalhes.codigoDisciplina}
                </Typography>
                <Typography variant="h6">
                  {detalhes.nome}
                </Typography>

                {(detalhes.criterios ?? []).map((criterio, indice) => (
                  <Stack
                    key={criterio.id ?? indice}
                    spacing={1}
                    sx={{
                      p: 2,
                      border: '1px solid var(--tutoria-borda, #CBD5E1)',
                      borderRadius: 2,
                    }}
                  >
                    <Typography fontWeight={700}>
                      {criterio.nome}
                    </Typography>
                    <Typography>
                      Peso: {criterio.pesoPadrao}
                    </Typography>
                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                      {criterio.descricao}
                    </Typography>
                    {criterio.rubrica && (
                      <Stack spacing={0.5}>
                        {Object.entries(criterio.rubrica).map(
                          ([nivel, descricao]) => (
                            <Typography
                              key={nivel}
                              variant="body2"
                              sx={{ whiteSpace: 'pre-wrap' }}
                            >
                              <strong>
                                {nivel.replace('p', '')}%:
                              </strong>{' '}
                              {descricao}
                            </Typography>
                          ),
                        )}
                      </Stack>
                    )}
                  </Stack>
                ))}
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={fechar} disabled={ocupado}>
            {janela === 'ver' ? 'Fechar' : 'Cancelar'}
          </Button>
          {janela === 'excluir' && (
            <Button
              variant="contained"
              color="error"
              disabled={ocupado}
              onClick={confirmarExclusao}
            >
              {ocupado ? 'Excluindo...' : 'Excluir'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
};