import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  Paper,
  Portal,
  Stack,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import mascoteGuia from '../../assets/tutore-guia.png';

type PapelTutorial = 'tutor' | 'aluno';

interface EtapaTutorial {
  alvo: string;
  titulo: string;
  mensagem: string;
}

interface Retangulo {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
  borderRadius: string;
}

interface TutorialGuiadoProps {
  aberto: boolean;
  papel: PapelTutorial;
  onFechar: () => void;
}

function criarCaminhoMascara(
  largura: number,
  altura: number,
  esquerda: number,
  topo: number,
  direita: number,
  base: number,
  raio: number,
): string {
  const raioLimitado = Math.max(0, Math.min(raio, (direita - esquerda) / 2, (base - topo) / 2));
  return [
    `M 0 0 H ${largura} V ${altura} H 0 Z`,
    `M ${esquerda + raioLimitado} ${topo}`,
    `H ${direita - raioLimitado}`,
    `Q ${direita} ${topo} ${direita} ${topo + raioLimitado}`,
    `V ${base - raioLimitado}`,
    `Q ${direita} ${base} ${direita - raioLimitado} ${base}`,
    `H ${esquerda + raioLimitado}`,
    `Q ${esquerda} ${base} ${esquerda} ${base - raioLimitado}`,
    `V ${topo + raioLimitado}`,
    `Q ${esquerda} ${topo} ${esquerda + raioLimitado} ${topo}`,
    'Z',
  ].join(' ');
}

const etapasPorPapel: Record<PapelTutorial, EtapaTutorial[]> = {
  aluno: [
    {
      alvo: 'aluno-boas-vindas',
      titulo: 'Boas-vindas!',
      mensagem:
        'Eu sou o Tutoré e vou mostrar como acompanhar suas atividades e aproveitar as salas de PBL.',
    },
    {
      alvo: 'aluno-minhas-turmas',
      titulo: 'Suas turmas',
      mensagem:
        'Aqui aparecem as turmas em que você participa. Toque em uma delas para entrar na sala e acompanhar os problemas e sessões.',
    },
    {
      alvo: 'aluno-adicionar-turma',
      titulo: 'Entre em uma turma',
      mensagem:
        'Use esta área para entrar com o código de convite recebido do seu tutor. Você também pode voltar a este tutorial pelo menu lateral.',
    },
  ],
  tutor: [
    {
      alvo: 'tutor-boas-vindas',
      titulo: 'Boas-vindas!',
      mensagem:
        'Olá, eu sou o Tutoré! Por aqui você organiza suas turmas e acompanha o desenvolvimento das atividades PBL.',
    },
    {
      alvo: 'tutor-minhas-turmas',
      titulo: 'Suas turmas',
      mensagem:
        'Nesta área ficam as turmas que você gerencia. Abra uma turma para acessar os alunos, problemas e sessões.',
    },
    {
      alvo: 'tutor-criar-turma',
      titulo: 'Crie uma turma',
      mensagem:
        'Quando precisar iniciar uma nova turma, use este espaço. Depois, você poderá configurar a sala e compartilhar o convite com os alunos.',
    },
  ],
};

export default function TutorialGuiado({
  aberto,
  papel,
  onFechar,
}: TutorialGuiadoProps) {
  const etapas = etapasPorPapel[papel];
  const [indiceEtapa, setIndiceEtapa] = useState(0);
  const [retanguloAlvo, setRetanguloAlvo] = useState<Retangulo | null>(null);
  const etapa = etapas[indiceEtapa];

  const fecharTutorial = useCallback(() => {
    setIndiceEtapa(0);
    setRetanguloAlvo(null);
    onFechar();
  }, [onFechar]);

  useEffect(() => {
    if (!aberto || !etapa) {
      setRetanguloAlvo(null);
      return;
    }

    let elemento: HTMLElement | null = null;
    let rolouParaAlvo = false;
    let intervalo: number | undefined;
    let medirAlvo = () => {};
    const observadorTamanho = new ResizeObserver(() => medirAlvo());

    medirAlvo = () => {
      const encontrado = document.querySelector<HTMLElement>(
        `[data-tutorial="${etapa.alvo}"]`,
      );

      if (encontrado && encontrado !== elemento) {
        elemento = encontrado;
        rolouParaAlvo = false;
        observadorTamanho.observe(encontrado);
      }

      if (!elemento || !elemento.isConnected) {
        setRetanguloAlvo((anterior) => (anterior ? null : anterior));
        return;
      }

      if (intervalo !== undefined) {
        window.clearInterval(intervalo);
        intervalo = undefined;
      }

      if (!rolouParaAlvo) {
        const retangulo = elemento.getBoundingClientRect();
        if (window.getComputedStyle(elemento).position !== 'fixed') {
          window.scrollBy({
            top: retangulo.top - 100,
            behavior: 'smooth',
          });
        }
        rolouParaAlvo = true;
      }

      const retangulo = elemento.getBoundingClientRect();
      const borderRadius = window.getComputedStyle(elemento).borderRadius;
      setRetanguloAlvo((anterior) => {
        const proximo = {
          top: retangulo.top,
          right: retangulo.right,
          bottom: retangulo.bottom,
          left: retangulo.left,
          width: retangulo.width,
          height: retangulo.height,
          borderRadius: borderRadius === '0px' ? '16px' : borderRadius,
        };
        if (
          anterior &&
          Math.abs(proximo.top - anterior.top) < 1 &&
          Math.abs(proximo.right - anterior.right) < 1 &&
          Math.abs(proximo.bottom - anterior.bottom) < 1 &&
          Math.abs(proximo.left - anterior.left) < 1 &&
          Math.abs(proximo.width - anterior.width) < 1 &&
          Math.abs(proximo.height - anterior.height) < 1 &&
          proximo.borderRadius === anterior.borderRadius
        ) {
          return anterior;
        }
        return proximo;
      });
    };

    const observador = new MutationObserver(medirAlvo);
    observador.observe(document.body, { childList: true, subtree: true });

    intervalo = window.setInterval(medirAlvo, 250);
    window.addEventListener('resize', medirAlvo);
    window.addEventListener('scroll', medirAlvo, true);
    medirAlvo();

    return () => {
      observador.disconnect();
      observadorTamanho.disconnect();
      if (intervalo !== undefined) {
        window.clearInterval(intervalo);
      }
      window.removeEventListener('resize', medirAlvo);
      window.removeEventListener('scroll', medirAlvo, true);
    };
  }, [aberto, etapa]);

  useEffect(() => {
    if (!aberto) return;

    const fecharComEscape = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        fecharTutorial();
      }
    };

    window.addEventListener('keydown', fecharComEscape);
    return () => window.removeEventListener('keydown', fecharComEscape);
  }, [aberto, fecharTutorial]);

  if (!aberto || !etapa) return null;

  const espacamento = 10;
  const esquerdaAlvo = retanguloAlvo
    ? Math.max(0, retanguloAlvo.left - espacamento)
    : 0;
  const topoAlvo = retanguloAlvo
    ? Math.max(0, retanguloAlvo.top - espacamento)
    : 0;
  const direitaAlvo = retanguloAlvo
    ? Math.min(window.innerWidth, retanguloAlvo.right + espacamento)
    : 0;
  const baseAlvo = retanguloAlvo
    ? Math.min(window.innerHeight, retanguloAlvo.bottom + espacamento)
    : 0;
  const raioBorda = retanguloAlvo
    ? Number.parseFloat(retanguloAlvo.borderRadius) || 0
    : 0;
  const raioMascara = retanguloAlvo?.borderRadius.endsWith('%')
    ? Math.min(retanguloAlvo.width, retanguloAlvo.height) * raioBorda / 100 + espacamento
    : raioBorda + espacamento;
  const larguraCartao = Math.min(420, window.innerWidth - 32);
  const alturaCartaoVisivel = Math.min(270, window.innerHeight - 32);
  const espacamentoCartao = 16;
  const topoAbaixo = retanguloAlvo
    ? retanguloAlvo.bottom + espacamentoCartao
    : 0;
  const topoAcima = retanguloAlvo
    ? retanguloAlvo.top - espacamentoCartao - alturaCartaoVisivel
    : 0;
  const cabeAbaixo =
    !!retanguloAlvo &&
    topoAbaixo + alturaCartaoVisivel <= window.innerHeight;
  const cabeAcima =
    !!retanguloAlvo && topoAcima >= espacamentoCartao;
  const cabeADireita =
    !!retanguloAlvo &&
    retanguloAlvo.right + espacamentoCartao + larguraCartao <=
      window.innerWidth - espacamentoCartao;
  const cabeAEsquerda =
    !!retanguloAlvo &&
    retanguloAlvo.left - espacamentoCartao - larguraCartao >=
      espacamentoCartao;
  const posicaoHorizontal =
    !cabeAbaixo && !cabeAcima && cabeADireita
      ? 'direita'
      : !cabeAbaixo && !cabeAcima && cabeAEsquerda
        ? 'esquerda'
        : null;
  const topoCartao = retanguloAlvo
    ? cabeAbaixo
      ? topoAbaixo
      : cabeAcima
        ? topoAcima
        : posicaoHorizontal
          ? Math.min(
              Math.max(
                espacamentoCartao,
                retanguloAlvo.top +
                  retanguloAlvo.height / 2 -
                  alturaCartaoVisivel / 2,
              ),
              window.innerHeight - alturaCartaoVisivel - espacamentoCartao,
            )
          : retanguloAlvo.top < window.innerHeight / 2
            ? window.innerHeight - alturaCartaoVisivel - espacamentoCartao
            : espacamentoCartao
    : Math.max(16, (window.innerHeight - alturaCartaoVisivel) / 2);
  const esquerdaCartao =
    retanguloAlvo && posicaoHorizontal === 'direita'
      ? retanguloAlvo.right + espacamentoCartao
      : retanguloAlvo && posicaoHorizontal === 'esquerda'
        ? retanguloAlvo.left - espacamentoCartao - larguraCartao
        : retanguloAlvo
          ? Math.min(
              Math.max(
                16,
                retanguloAlvo.left +
                  retanguloAlvo.width / 2 -
                  larguraCartao / 2,
              ),
              window.innerWidth - larguraCartao - 16,
            )
          : Math.max(16, (window.innerWidth - larguraCartao) / 2);

  const avancar = () => {
    if (indiceEtapa === etapas.length - 1) {
      fecharTutorial();
      return;
    }
    setIndiceEtapa((indice) => indice + 1);
  };

  return (
    <Portal>
      <Box
        role="presentation"
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 1400,
          pointerEvents: 'none',
        }}
      >
        {retanguloAlvo ? (
          <>
            <Box
              component="svg"
              aria-hidden="true"
              viewBox={`0 0 ${window.innerWidth} ${window.innerHeight}`}
              preserveAspectRatio="none"
              sx={{
                position: 'fixed',
                inset: 0,
                width: '100vw',
                height: '100vh',
                pointerEvents: 'auto',
              }}
            >
              <path
                d={criarCaminhoMascara(
                  window.innerWidth,
                  window.innerHeight,
                  esquerdaAlvo,
                  topoAlvo,
                  direitaAlvo,
                  baseAlvo,
                  raioMascara,
                )}
                fill="rgba(15, 23, 42, 0.68)"
                fillRule="evenodd"
              />
            </Box>
            <Box
              aria-hidden="true"
              sx={{
                position: 'fixed',
                top: topoAlvo,
                left: esquerdaAlvo,
                width: direitaAlvo - esquerdaAlvo,
                height: baseAlvo - topoAlvo,
                boxSizing: 'border-box',
                border: '3px solid #FF6B35',
                borderRadius: `${raioMascara}px`,
                boxShadow: '0 0 0 3px #FFFFFF',
                pointerEvents: 'auto',
              }}
            />
          </>
        ) : (
          <Box
            sx={{
              position: 'fixed',
              inset: 0,
              bgcolor: 'rgba(15, 23, 42, 0.68)',
              pointerEvents: 'auto',
            }}
          />
        )}

        <Paper
          role="dialog"
          aria-modal="true"
          aria-labelledby="tutorial-tutore-titulo"
          elevation={12}
          sx={{
            position: 'fixed',
            top: topoCartao,
            left: esquerdaCartao,
            width: larguraCartao,
            boxSizing: 'border-box',
            p: { xs: 2, sm: 2.5 },
            borderRadius: 4,
            pointerEvents: 'auto',
            maxHeight: 'calc(100vh - 32px)',
            overflowY: 'auto',
          }}
        >
          <IconButton
            aria-label="Fechar tutorial"
            onClick={fecharTutorial}
            size="small"
            sx={{ position: 'absolute', top: 10, right: 10, zIndex: 1 }}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              sx={{
                width: { xs: 82, sm: 105 },
                height: { xs: 112, sm: 142 },
                flexShrink: 0,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Box
                component="img"
                src={mascoteGuia}
                alt="Tutoré explicando o sistema"
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                }}
              />
            </Box>
            <Box sx={{ minWidth: 0, pr: 2 }}>
              <Typography
                variant="overline"
                sx={{ color: 'var(--tutoria-link, #056AB5)', fontWeight: 700, lineHeight: 1.4 }}
              >
                Tutoré · Etapa {indiceEtapa + 1} de {etapas.length}
              </Typography>
              <Typography
                id="tutorial-tutore-titulo"
                variant="h6"
                sx={{ color: 'var(--tutoria-texto, #1B2A4A)', fontWeight: 800, mb: 0.5 }}
              >
                {etapa.titulo}
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: 'var(--tutoria-texto-secundario, #475569)', lineHeight: 1.55 }}
              >
                {etapa.mensagem}
              </Typography>
            </Box>
          </Stack>

          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mt: 2 }}
          >
            <Button
              onClick={fecharTutorial}
              color="inherit"
              sx={{ textTransform: 'none', color: 'var(--tutoria-texto-secundario, #64748B)' }}
            >
              Sair do tutorial
            </Button>
            <Stack direction="row" spacing={1}>
              {indiceEtapa > 0 && (
                <Button
                  onClick={() => setIndiceEtapa((indice) => indice - 1)}
                  sx={{ textTransform: 'none' }}
                >
                  Voltar
                </Button>
              )}
              <Button
                variant="contained"
                onClick={avancar}
                sx={{
                  bgcolor: 'var(--tutoria-botao-primario, #056AB5)',
                  color: '#FFFFFF',
                  borderRadius: 2,
                  textTransform: 'none',
                  '&:hover': { bgcolor: 'var(--tutoria-botao-primario-hover, #04538E)' },
                }}
              >
                {indiceEtapa === etapas.length - 1 ? 'Concluir' : 'Próximo'}
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </Box>
    </Portal>
  );
}
