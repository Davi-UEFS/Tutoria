import { useId } from 'react';
import type { PontoEvolucao } from '../types/salaGeral';
import { formatarNota } from '../utils/formatar';

interface Props {
  ordemProblemas: string[];
  pontos: PontoEvolucao[];
}

// Área do gráfico (unidades do viewBox)
const LARGURA = 240;
const ALTURA = 100;
const X_INICIO = 24; // 10% da largura
const X_FIM = 216; // 90% da largura
const Y_BASE = 66; // y do ponto de menor nota
const Y_CHAO = 90; // base do preenchimento

export default function EvolucaoPorProblemaCard({ ordemProblemas, pontos }: Props) {
  const idGradiente = `evolucao-${useId().replace(/:/g, '')}`;

  const slots = Math.max(ordemProblemas.length, 2);
  const xDoSlot = (i: number) => X_INICIO + (i * (X_FIM - X_INICIO)) / (slots - 1);

  const dados = pontos
    .map((p) => ({ ...p, indice: ordemProblemas.indexOf(p.rotulo) }))
    .filter((p) => p.indice >= 0)
    .sort((a, b) => a.indice - b.indice);

  const notas = dados.map((p) => p.nota);
  const menor = Math.min(...notas);
  const maior = Math.max(...notas);
  const amplitude = maior - menor;
  const pxPorNota = Math.min(40, 36 / (amplitude || 1));

  const xs = dados.map((p) => xDoSlot(p.indice));
  const ys = dados.map((p) => Y_BASE - (p.nota - menor) * pxPorNota);
  const indiceMaior = notas.indexOf(maior);

  let linha = '';
  if (dados.length >= 2) {
    linha = `M ${xs[0]} ${ys[0]}`;
    for (let i = 1; i < dados.length; i++) {
      const meio = (xs[i - 1] + xs[i]) / 2;
      linha += ` C ${meio} ${ys[i - 1]}, ${meio} ${ys[i]}, ${xs[i]} ${ys[i]}`;
    }
  }
  const area = linha ? `${linha} L ${xs[xs.length - 1]} ${Y_CHAO} L ${xs[0]} ${Y_CHAO} Z` : '';

  const variacao = dados.length >= 2 ? dados[dados.length - 1].nota - dados[0].nota : null;

  return (
    <article className="card card--evolucao">
      <header className="card__cabecalho">
        <h2 className="card__titulo">
          <span className="card__ponto" aria-hidden="true" />
          Evolução por Problema
        </h2>
        {variacao !== null && (
          <span className={variacao >= 0 ? 'selo selo--positivo' : 'selo selo--negativo'}>
            {variacao >= 0 ? '+' : '−'}
            {formatarNota(Math.abs(variacao))} pts evolução
          </span>
        )}
      </header>
      <p className="card__subtitulo">Complexidade: {ordemProblemas.join(' → ')}</p>

      {dados.length === 0 ? (
        <p className="card__vazio">Ainda não há notas por problema.</p>
      ) : (
        <svg
          className="grafico"
          viewBox={`0 0 ${LARGURA} ${ALTURA}`}
          role="img"
          aria-label={`Evolução das notas: ${dados.map((p) => `${p.rotulo} ${formatarNota(p.nota)}`).join(', ')}`}
        >
          <defs>
            <linearGradient id={idGradiente} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--tutoria-link, #0568B4)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--tutoria-link, #0568B4)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[30, 52, 74].map((y) => (
            <line key={y} x1="0" x2={LARGURA} y1={y} y2={y} stroke="var(--tutoria-borda, #E8EEF5)" strokeWidth="1" />
          ))}

          {area && <path d={area} fill={`url(#${idGradiente})`} />}
          {linha && <path d={linha} fill="none" stroke="var(--tutoria-link, #0568B4)" strokeWidth="2" strokeLinecap="round" />}

          {dados.map((p, i) => (
            <g key={p.rotulo}>
              <circle cx={xs[i]} cy={ys[i]} r="3.6" fill="var(--tutoria-painel, #fff)" stroke="var(--tutoria-link, #0568B4)" strokeWidth="2" />
              <text
                x={xs[i]}
                y={i === indiceMaior ? ys[i] - 9 : ys[i] + 16}
                textAnchor="middle"
                className="grafico__rotulo"
              >
                {p.rotulo} · {formatarNota(p.nota)}
              </text>
            </g>
          ))}
        </svg>
      )}
    </article>
  );
}