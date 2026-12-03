import { useState } from 'react';
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import EventAvailableRoundedIcon from '@mui/icons-material/EventAvailableRounded';
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded';
import ExpandLessRoundedIcon from '@mui/icons-material/ExpandLessRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Collapse,
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import type { MetricasSala } from '../types/salaGeral';

interface SalaGeralIndicadoresProps {
  metricas: MetricasSala;
}

function formatarNumero(valor: number, casas = 1): string {
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

function formatarNota(valor: number): string {
  return formatarNumero(valor, 2);
}

function formatarResumoFaltas(faltasNaoJustificadas: number, faltasJustificadas: number): string {
  return `${faltasNaoJustificadas} falta${faltasNaoJustificadas === 1 ? '' : 's'} sem justificativa e ${faltasJustificadas} justificad${faltasJustificadas === 1 ? 'a' : 'as'}`;
}

function formatarSessoesComNota(quantidade: number): string {
  return `${quantidade} ${quantidade === 1 ? 'sessão' : 'sessões'} com nota`;
}

type TipoGrafico = 'problema' | 'sessao';

interface PontoGrafico {
  id: string;
  descricao: string;
  rotuloEixo: string;
  nota: number;
  amostra: string;
}

function formatarData(dataIso: string): string {
  const [ano, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function Evolucao({ metricas }: SalaGeralIndicadoresProps) {
  const alunosAvaliados = metricas.mediasPorAluno.length;
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [tipoGrafico, setTipoGrafico] = useState<TipoGrafico>('problema');
  const [pontoSelecionadoId, setPontoSelecionadoId] = useState<string | null>(null);
  const [legendaAberta, setLegendaAberta] = useState(false);
  const evolucaoPorSessao = metricas.evolucaoPorSessao ?? [];
  const dadosPorSessaoDisponiveis = metricas.evolucaoPorSessao !== undefined
    && metricas.evolucaoPorSessao !== null;
  const pontos: PontoGrafico[] = tipoGrafico === 'problema'
    ? metricas.evolucao.map((ponto, indice) => ({
      id: ponto.problemaId,
      descricao: ponto.rotulo,
      rotuloEixo: `P${indice + 1}`,
      nota: ponto.nota,
      amostra: formatarSessoesComNota(ponto.sessoesComNota),
    }))
    : evolucaoPorSessao.map((ponto, indice) => ({
      id: ponto.sessaoId,
      descricao: `${formatarData(ponto.dataPlanejada)} · ${ponto.problemaTitulo}`,
      rotuloEixo: `S${indice + 1}`,
      nota: ponto.nota,
      amostra: `${ponto.alunosComNota} ${ponto.alunosComNota === 1 ? 'aluno' : 'alunos'} com nota`,
    }));
  const largura = mobile ? Math.max(340, 60 + pontos.length * 88) : 640;
  const altura = mobile ? 220 : 190;
  const topo = mobile ? 24 : 18;
  const base = mobile ? 168 : 148;
  const esquerda = 42;
  const direita = largura - 20;
  const marcasEixo = mobile ? [0, 5, 10] : [0, 2, 4, 6, 8, 10];
  const entidadeGrafico = tipoGrafico === 'problema' ? 'problema' : 'sessão';
  const entidadesGrafico = tipoGrafico === 'problema' ? 'problemas' : 'sessões';
  const pontoSelecionado = pontos.find(ponto => ponto.id === pontoSelecionadoId);
  const coordenadas = pontos.map((ponto, indice) => ({
    ...ponto,
    x: pontos.length === 1
      ? (esquerda + direita) / 2
      : esquerda + (indice / (pontos.length - 1)) * (direita - esquerda),
    y: topo + ((10 - ponto.nota) / 10) * (base - topo),
  }));

  return (
    <Card className="indicador-card indicador-card--evolucao" variant="outlined">
      <CardContent>
        <div className="indicador-card__cabecalho">
          <div>
            <div className="indicador-card__titulo">
              <span className="indicador-card__ponto" />
              <Select<TipoGrafico>
                className="indicador-grafico__seletor"
                inputProps={{ 'aria-label': 'Tipo de gráfico' }}
                value={tipoGrafico}
                variant="standard"
                disableUnderline
                onChange={evento => {
                  setTipoGrafico(evento.target.value);
                  setPontoSelecionadoId(null);
                }}
              >
                <MenuItem value="problema">Evolução por problema</MenuItem>
                <MenuItem value="sessao">Evolução por sessão</MenuItem>
              </Select>
            </div>
            <Typography className="indicador-card__subtitulo">
              Nota final média por {tipoGrafico === 'problema' ? 'problema' : 'sessão'} · escala de 0 a 10
            </Typography>
          </div>
          <span className="indicador-selo">
            {alunosAvaliados} {alunosAvaliados === 1 ? 'aluno avaliado' : 'alunos avaliados'}
          </span>
        </div>

        {pontos.length === 0 ? (
          <Typography className="indicador-vazio">
            {tipoGrafico === 'problema'
              ? 'Ainda não há avaliações concluídas para comparar os problemas.'
              : dadosPorSessaoDisponiveis
                ? 'Ainda não há avaliações concluídas para comparar as sessões.'
                : 'Os dados deste gráfico não estão disponíveis no momento. Tente novamente mais tarde.'}
          </Typography>
        ) : (
          <>
            <Box className="indicador-grafico">
              <svg
                viewBox={`0 0 ${largura} ${altura}`}
                style={{ minWidth: mobile ? largura : undefined }}
                role="img"
                aria-label={`Evolução das notas médias por ${entidadeGrafico} em ${pontos.length} ${pontos.length === 1 ? entidadeGrafico : entidadesGrafico}`}
              >
                {marcasEixo.map(nota => {
                  const y = topo + ((10 - nota) / 10) * (base - topo);
                  return (
                    <g key={nota}>
                      <line x1={esquerda} x2={direita} y1={y} y2={y} className="indicador-grafico__grade" />
                      <text x={esquerda - 10} y={y + 3} textAnchor="end" className="indicador-grafico__eixo">
                        {nota}
                      </text>
                    </g>
                  );
                })}
                {coordenadas.length > 1 && (
                  <polyline
                    points={coordenadas.map(ponto => `${ponto.x},${ponto.y}`).join(' ')}
                    className="indicador-grafico__linha"
                  />
                )}
                {coordenadas.map(ponto => (
                  <g
                    key={ponto.id}
                    className={mobile ? 'indicador-grafico__alvo' : undefined}
                    role={mobile ? 'button' : undefined}
                    tabIndex={mobile ? 0 : undefined}
                    aria-label={mobile
                      ? `Ver detalhes de ${ponto.rotuloEixo}, nota média ${formatarNota(ponto.nota)}`
                      : undefined}
                    onClick={() => mobile && setPontoSelecionadoId(ponto.id)}
                    onKeyDown={(event) => {
                      if (mobile && (event.key === 'Enter' || event.key === ' ')) {
                        event.preventDefault();
                        setPontoSelecionadoId(ponto.id);
                      }
                    }}
                  >
                    <circle
                      cx={ponto.x}
                      cy={ponto.y}
                      r={mobile ? 7 : 5}
                      className={`indicador-grafico__ponto${pontoSelecionadoId === ponto.id ? ' indicador-grafico__ponto--selecionado' : ''}`}
                    >
                      <title>{`${ponto.rotuloEixo} · ${ponto.descricao}: nota média ${formatarNota(ponto.nota)} · ${ponto.amostra}`}</title>
                    </circle>
                    <text
                      x={ponto.x}
                      y={Math.max(ponto.y - 11, 12)}
                      textAnchor="middle"
                      className="indicador-grafico__nota"
                    >
                      {formatarNota(ponto.nota)}
                    </text>
                    <text x={ponto.x} y={base + 22} textAnchor="middle" className="indicador-grafico__eixo">
                      {ponto.rotuloEixo}
                    </text>
                  </g>
                ))}
              </svg>
            </Box>
            {mobile && pontos.length > 3 && (
              <Typography className="indicador-grafico__dica">
                Deslize para ver mais {tipoGrafico === 'problema' ? 'problemas' : 'sessões'}
              </Typography>
            )}
            {mobile && pontoSelecionado && (
              <Box className="indicador-grafico__detalhe" aria-live="polite">
                <span>{pontoSelecionado.rotuloEixo}</span>
                <div>
                  <strong>{pontoSelecionado.descricao}</strong>
                  <small>
                    Média {formatarNota(pontoSelecionado.nota)} · {pontoSelecionado.amostra}
                  </small>
                </div>
              </Box>
            )}
            <Button
              aria-expanded={legendaAberta}
              aria-controls="legenda-evolucao-grafico"
              onClick={() => setLegendaAberta(aberta => !aberta)}
              sx={{ mt: 1, textTransform: 'none', fontWeight: 700 }}
            >
              {legendaAberta ? 'Ocultar legenda' : 'Ver legenda'}
            </Button>
            {legendaAberta && (
              <ol
                id="legenda-evolucao-grafico"
                className="indicador-pontos"
                aria-label={`${entidadesGrafico} exibidos no gráfico`}
              >
                {pontos.map(ponto => (
                  <li key={ponto.id}>
                    <span>{ponto.rotuloEixo}</span>
                    <strong title={ponto.descricao}>{ponto.descricao}</strong>
                    <small>{ponto.amostra}</small>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DistribuicaoDesempenho({ metricas }: SalaGeralIndicadoresProps) {
  const totalAvaliados = metricas.mediasPorAluno.length;
  const altaQtd = metricas.mediasPorAluno.filter(media => media >= 8.5).length;
  const baixaQtd = metricas.mediasPorAluno.filter(media => media < 7).length;
  const mediaQtd = totalAvaliados - altaQtd - baixaQtd;

  return (
    <Card className="indicador-card" variant="outlined">
      <CardContent>
        <div className="indicador-card__cabecalho">
          <Typography component="h2" className="indicador-card__titulo">
            <GroupsRoundedIcon fontSize="small" />
            Distribuição de desempenho
          </Typography>
          <span className="indicador-selo indicador-selo--neutro">
            {totalAvaliados} {totalAvaliados === 1 ? 'aluno' : 'alunos'}
          </span>
        </div>
        {totalAvaliados === 0 ? (
          <Typography className="indicador-vazio">
            A distribuição aparecerá após as primeiras avaliações.
          </Typography>
        ) : (
          <>
            <div className="indicador-barra" aria-label="Distribuição das médias dos alunos">
              <span className="indicador-barra__alta" style={{ flexGrow: altaQtd / totalAvaliados }} />
              <span className="indicador-barra__media" style={{ flexGrow: mediaQtd / totalAvaliados }} />
              <span className="indicador-barra__baixa" style={{ flexGrow: baixaQtd / totalAvaliados }} />
            </div>
            <ul className="indicador-legenda">
              <li><span className="indicador-legenda__ponto indicador-legenda__ponto--alta" /><span>≥ 8,5</span><strong>{altaQtd}</strong></li>
              <li><span className="indicador-legenda__ponto indicador-legenda__ponto--media" /><span>7,0 a &lt; 8,5</span><strong>{mediaQtd}</strong></li>
              <li><span className="indicador-legenda__ponto indicador-legenda__ponto--baixa" /><span>&lt; 7,0</span><strong>{baixaQtd}</strong></li>
            </ul>
            <Typography className="indicador-card__nota">
              Faixas calculadas pela média individual das notas finais registradas.
            </Typography>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function CriteriosAtencao({ metricas }: SalaGeralIndicadoresProps) {
  const criterios = metricas.criterios.slice(0, 4);

  return (
    <Card className="indicador-card" variant="outlined">
      <CardContent>
        <div className="indicador-card__cabecalho">
          <Typography component="h2" className="indicador-card__titulo">
            <FactCheckRoundedIcon fontSize="small" />
            Critérios para acompanhar
          </Typography>
          {criterios.length > 0 && <span className="indicador-selo indicador-selo--neutro">menores médias</span>}
        </div>
        {criterios.length === 0 ? (
          <Typography className="indicador-vazio">
            Ainda não há notas de critérios disponíveis.
          </Typography>
        ) : (
          <Stack spacing={1.5} className="indicador-criterios">
            {criterios.map(criterio => (
              <Box key={criterio.criterioModeloId}>
                <div className="indicador-criterio__rotulo">
                  <Typography title={criterio.nome}>{criterio.nome}</Typography>
                  <strong>{formatarNumero(criterio.mediaPercentual, 0)}%</strong>
                </div>
                <LinearProgress
                  variant="determinate"
                  value={Math.min(100, Math.max(0, criterio.mediaPercentual))}
                  aria-label={`Média do critério ${criterio.nome}`}
                  className="indicador-criterio__barra"
                />
                <Typography className="indicador-criterio__amostra">
                  {criterio.avaliacoes} {criterio.avaliacoes === 1 ? 'avaliação' : 'avaliações'}
                </Typography>
              </Box>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

export default function SalaGeralIndicadores({ metricas }: SalaGeralIndicadoresProps) {
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [detalhesAbertos, setDetalhesAbertos] = useState(false);
  const sessoesInfo = `${metricas.sessoesConcluidas} concluídas · ${metricas.sessoesPlanejadas} planejadas`;
  const coberturaInfo = metricas.coberturaAvaliacao === null
    ? 'Ainda não há presenças registradas.'
    : `Avaliações registradas em ${formatarNumero(metricas.coberturaAvaliacao, 0)}% das presenças.`;

  return (
    <section className="painel-geral" aria-label="Análise geral da turma">
      <div className="indicador-resumos">
        <Card className="indicador-resumo" variant="outlined">
          <InsightsRoundedIcon />
          <div>
            <strong>{metricas.mediaTurma === null ? '—' : formatarNota(metricas.mediaTurma)}</strong>
            <span>Média da turma</span>
          </div>
        </Card>
        <Card className="indicador-resumo" variant="outlined">
          <EventAvailableRoundedIcon />
          <div>
            <strong>{metricas.presenca === null ? '—' : `${formatarNumero(metricas.presenca, 0)}%`}</strong>
            <span>Presença média</span>
          </div>
        </Card>
        <Card className="indicador-resumo" variant="outlined">
          <FactCheckRoundedIcon />
          <div>
            <strong>{metricas.sessoesConcluidas}</strong>
            <span>Sessões concluídas</span>
          </div>
        </Card>
        <Card className="indicador-resumo indicador-resumo--texto" variant="outlined">
          <GroupsRoundedIcon />
          <div>
            <strong>{metricas.alunos}</strong>
            <span>Alunos ativos na turma</span>
          </div>
        </Card>
      </div>

      <div className="indicador-grade">
        <Evolucao metricas={metricas} />
      </div>

      {mobile && (
        <Button
          aria-expanded={detalhesAbertos}
          aria-controls="detalhes-indicadores-turma"
          onClick={() => setDetalhesAbertos(aberto => !aberto)}
          endIcon={detalhesAbertos ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
          sx={{ mt: 1, textTransform: 'none', fontWeight: 700 }}
        >
          {detalhesAbertos ? 'Mostrar menos indicadores' : 'Ver mais indicadores'}
        </Button>
      )}

      <Collapse in={!mobile || detalhesAbertos} timeout="auto">
        <div id="detalhes-indicadores-turma">
          <div className="indicador-grade">
            <DistribuicaoDesempenho metricas={metricas} />
            <CriteriosAtencao metricas={metricas} />
          </div>
          {metricas.sessoesConcluidas > 0 ? (
            <Alert severity="info" className="indicador-observacao">
              {sessoesInfo}. {coberturaInfo}
              {' '}{formatarResumoFaltas(metricas.faltasNaoJustificadas, metricas.faltasJustificadas)}.
            </Alert>
          ) : (
            <Alert severity="info" className="indicador-observacao">
              {metricas.sessoesTotais === 0
                ? 'Ainda não há sessões cadastradas nesta turma.'
                : `${sessoesInfo}. Os indicadores de presença e notas serão calculados após a realização das sessões.`}
            </Alert>
          )}
        </div>
      </Collapse>
    </section>
  );
}
