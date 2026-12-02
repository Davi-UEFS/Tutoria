import { Box, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import ScrollReveal from './ScrollReveal';

interface DiagramStep {
  number: number;
  color: string;
  title: string;
  description: string;
  startAngle: number;
  endAngle: number;
}

// Ângulos em graus, 0° = direita, sentido horário (eixo Y da tela cresce para baixo).
// 5 passos iguais de 72°, começando no topo (-90°), replicando a distribuição
// da referência (1 no topo, seguindo em sentido horário até 5 à esquerda).
const ANGLES: Array<[number, number]> = [
  [-90, -18],
  [-18, 54],
  [54, 126],
  [126, 198],
  [198, 270],
];

const VIEW_SIZE = 400;
const CENTER = VIEW_SIZE / 2;
const OUTER_RADIUS = 92;
const INNER_RADIUS = 58;
const GAP_DEGREES = 3;
const LABEL_RADIUS = 140;

function polarToPoint(angleDeg: number, radius: number) {
  const angleRad = (angleDeg * Math.PI) / 180;
  return {
    x: CENTER + radius * Math.cos(angleRad),
    y: CENTER + radius * Math.sin(angleRad),
  };
}

function describeDonutSegment(startAngle: number, endAngle: number) {
  const outerStart = polarToPoint(startAngle, OUTER_RADIUS);
  const outerEnd = polarToPoint(endAngle, OUTER_RADIUS);
  const innerStart = polarToPoint(startAngle, INNER_RADIUS);
  const innerEnd = polarToPoint(endAngle, INNER_RADIUS);
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${OUTER_RADIUS} ${OUTER_RADIUS} 0 ${largeArcFlag} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${INNER_RADIUS} ${INNER_RADIUS} 0 ${largeArcFlag} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

/**
 * Anel segmentado com 5 etapas (SVG, calculado via trigonometria) + labels
 * posicionados ao redor via porcentagem, na mesma escala do viewBox. As cores
 * vêm do tema do projeto via useTheme — o atributo `fill` do SVG não entende
 * tokens como "primary.main", por isso resolvemos o valor aqui (diferente dos
 * textos dos labels abaixo, que usam sx normalmente).
 */
const MethodologyDiagram = () => {
  const theme = useTheme();

  const stepColors = [
    theme.palette.primary.dark,
    theme.palette.warning.main,
    theme.palette.secondary.dark,
    theme.palette.secondary.main,
    theme.palette.primary.light,
  ];

  const steps: DiagramStep[] = [
    {
      number: 1,
      color: stepColors[0],
      title: 'Introdução ao PBL e avaliação contínua de projetos',
      description: 'Dê o primeiro passo para transformar sua sala de aula.',
      startAngle: ANGLES[0][0],
      endAngle: ANGLES[0][1],
    },
    {
      number: 2,
      color: stepColors[1],
      title: 'Empatia e definição',
      description: 'Observe, escute e comprenda desafios.',
      startAngle: ANGLES[1][0],
      endAngle: ANGLES[1][1],
    },
    {
      number: 3,
      color: stepColors[2],
      title: 'Ideação e protótipo',
      description: 'Crie, inove e dê forma.',
      startAngle: ANGLES[2][0],
      endAngle: ANGLES[2][1],
    },
    {
      number: 4,
      color: stepColors[3],
      title: 'Teste e compartilhamento',
      description: 'Coloque as ideias no mundo e experimente.',
      startAngle: ANGLES[3][0],
      endAngle: ANGLES[3][1],
    },
    {
      number: 5,
      color: stepColors[4],
      title: 'Feedback e balanço da aprendizagem',
      description: 'Reflita e aprenda a própria prática.',
      startAngle: ANGLES[4][0],
      endAngle: ANGLES[4][1],
    },
  ];

  const renderRingSegments = () =>
    steps.map((step) => {
      const path = describeDonutSegment(
        step.startAngle + GAP_DEGREES,
        step.endAngle - GAP_DEGREES,
      );
      const mid = (step.startAngle + step.endAngle) / 2;
      const numberPoint = polarToPoint(
        mid,
        (OUTER_RADIUS + INNER_RADIUS) / 2,
      );

      return (
        <g key={step.number}>
          <path d={path} fill={step.color} />
          <text
            x={numberPoint.x}
            y={numberPoint.y}
            fill="#fff"
            fontSize={26}
            fontWeight={700}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {step.number}
          </text>
        </g>
      );
    });

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        maxWidth: { xs: 460, sm: 420, md: 540 },
        mx: 'auto',
        aspectRatio: { xs: 'auto', sm: '1 / 1' },
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          display: { xs: 'none', sm: 'block' },
        }}
      >
        <svg
          viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
          style={{ width: '100%', height: '100%', display: 'block', position: 'absolute', inset: 0 }}
        >
          {renderRingSegments()}
        </svg>
      </Box>

      {steps.map((step) => {
        const mid = (step.startAngle + step.endAngle) / 2;
        const point = polarToPoint(mid, LABEL_RADIUS);
        const isRightSide = Math.cos((mid * Math.PI) / 180) >= 0;
        const leftPercent = (point.x / VIEW_SIZE) * 100;
        const topPercent = (point.y / VIEW_SIZE) * 100;

        return (
          <Box
            key={step.number}
            sx={{
              position: 'absolute',
              left: `${leftPercent}%`,
              top: `${topPercent}%`,
              transform: isRightSide ? 'translateY(-50%)' : 'translate(-100%, -50%)',
              width: { xs: 96, sm: 128, md: 156 },
              textAlign: isRightSide ? 'left' : 'right',
              display: { xs: 'none', sm: 'block' },
            }}
          >
            <Typography
              component="p"
              sx={{
                fontWeight: 700,
                color: `var(--tutoria-texto, ${step.color})`,
                lineHeight: 1.25,
                fontSize: { xs: '0.63rem', sm: '0.72rem', md: '0.8rem' },
              }}
            >
              {step.title}
            </Typography>
            <Typography
              component="p"
              sx={{
                color: 'text.secondary',
                lineHeight: 1.3,
                fontSize: { xs: '0.6rem', sm: '0.68rem', md: '0.75rem' },
                mt: 0.25,
              }}
            >
              {step.description}
            </Typography>
          </Box>
        );
      })}

      <Box
        sx={{
          display: { xs: 'flex', sm: 'none' },
          flexDirection: 'column',
          gap: 1.5,
          width: '100%',
        }}
      >
        <ScrollReveal
          sx={{
            width: 240,
            maxWidth: '100%',
            aspectRatio: '1 / 1',
            mx: 'auto',
            mb: 1,
          }}
        >
          <svg
            viewBox="100 100 200 200"
            role="img"
            aria-label="Diagrama circular das cinco etapas do PBL"
            style={{ width: '100%', height: '100%', display: 'block' }}
          >
            {renderRingSegments()}
          </svg>
        </ScrollReveal>

        {steps.map((step, index) => (
          <ScrollReveal key={step.number} delayMs={index * 80} sx={{ width: '100%' }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.5,
                p: 2,
                border: '1px solid',
                borderColor: 'var(--tutoria-borda, #EEEEEE)',
                borderRadius: 2,
                backgroundColor: 'background.paper',
                boxShadow: 1,
              }}
            >
              <Box
                component="span"
                sx={{
                  width: 36,
                  height: 36,
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  backgroundColor: step.color,
                  color: 'common.white',
                  fontWeight: 700,
                }}
              >
                {step.number}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  component="p"
                  sx={{
                    fontWeight: 700,
                    color: step.color,
                    lineHeight: 1.3,
                    fontSize: '0.9rem',
                  }}
                >
                  {step.title}
                </Typography>
                <Typography
                  component="p"
                  sx={{
                    color: 'text.secondary',
                    lineHeight: 1.4,
                    fontSize: '0.8rem',
                    mt: 0.5,
                  }}
                >
                  {step.description}
                </Typography>
              </Box>
            </Box>
          </ScrollReveal>
        ))}
      </Box>
    </Box>
  );
};

export default MethodologyDiagram;
