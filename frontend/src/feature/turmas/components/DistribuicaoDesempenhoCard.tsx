import { IconBarChart } from './icons';

interface Props {
  distribuicao: {
    totalAlunos: number;
    altaQtd: number;
    mediaQtd: number;
    baixaQtd: number;
  };
}

export default function DistribuicaoDesempenhoCard({ distribuicao }: Props) {
  const { totalAlunos, altaQtd, mediaQtd, baixaQtd } = distribuicao;

  const percentual = (qtd: number) => (totalAlunos > 0 ? Math.round((qtd / totalAlunos) * 100) : 0);
  const largura = (qtd: number) => (totalAlunos > 0 ? (qtd / totalAlunos) * 100 : 0);

  const faixas = [
    { chave: 'alta', texto: '≥ 8,5', qtd: altaQtd, cor: 'var(--verde)' },
    { chave: 'media', texto: '7,0 – 8,4', qtd: mediaQtd, cor: 'var(--amarelo)' },
    { chave: 'baixa', texto: '< 7,0', qtd: baixaQtd, cor: 'var(--tutoria-borda-destaque, #CBD5E1)' },
  ];

  return (
    <article className="card card--distribuicao">
      <header className="card__cabecalho">
        <h2 className="card__titulo">
          <IconBarChart className="card__icone" width={16} height={16} />
          Distribuição de Desempenho
        </h2>
        <span className="selo selo--neutro">
          {totalAlunos} {totalAlunos === 1 ? 'aluno' : 'alunos'}
        </span>
      </header>

      <div
        className="barra"
        role="img"
        aria-label={faixas.map((f) => `${f.texto}: ${percentual(f.qtd)}%`).join(', ')}
      >
        {faixas.slice(0, 2).map((f) => (
          <span key={f.chave} className="barra__trecho" style={{ width: `${largura(f.qtd)}%`, background: f.cor }} />
        ))}
      </div>

      <ul className="legenda">
        {faixas.map((f) => (
          <li key={f.chave} className="legenda__item">
            <span className="legenda__ponto" style={{ background: f.cor }} aria-hidden="true" />
            {f.texto}: <strong>{percentual(f.qtd)}%</strong> ({f.qtd})
          </li>
        ))}
      </ul>
    </article>
  );
}
