import { useState } from 'react';
import { Alert, Avatar, Button, CircularProgress } from '@mui/material';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import type { AlunoTurmaResponse } from '../../../shared/services/inscricaoService';
import type { Sessao } from '../../../shared/services/sessaoService';
import { obterNumeroSessaoNaTurma } from '../../../shared/utils/numeroSessao';
import type { ItemChamadaResponse } from '../../../shared/services/chamadaService';
import type { AvaliacaoAlunoResponse } from '../../../shared/services/avaliacaoService';
import type { CriterioConfigurado } from '../../../shared/services/turmaService';
import type { NotaHistoricoSessao } from '../services/historicoDesempenhoService';

export interface DesempenhoSessaoAluno {
  sessao: Sessao;
  participacao: ItemChamadaResponse;
  notaConsolidada: NotaHistoricoSessao;
  avaliacao: AvaliacaoAlunoResponse | null;
  carregandoAvaliacao: boolean;
  erroAvaliacao: boolean;
}
export interface GrupoHistoricoAluno {
  problemaId: string;
  nome: string;
  mediaFinal: number | null;
  sessoes: DesempenhoSessaoAluno[];
}
interface Props {
  aluno: AlunoTurmaResponse;
  frequencia: number | null;
  media: number | null;
  todasSessoes: Sessao[];
  grupos: GrupoHistoricoAluno[];
  criterios: CriterioConfigurado[];
  carregando: boolean;
  erro: string;
  onEditar: (sessaoId: string) => void;
  somenteLeitura?: boolean;
}
const nota = (valor: number | null | undefined) => valor == null ? '—' : valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function HistoricoAluno({ aluno, frequencia, media, todasSessoes, grupos, criterios, carregando, erro, onEditar, somenteLeitura = false }: Props) {
  const [editando, setEditando] = useState(false);
  return (
    <section className="historico" aria-label="Histórico de desempenho do aluno">
      <div className="historico__perfil">
        <Avatar src={aluno.fotoPerfilUrl ?? undefined} alt={aluno.nome} className="historico__foto">{aluno.nome.charAt(0)}</Avatar>
        <div className="historico__identidade">
          <h2>{aluno.nome}</h2>
          <div className="historico__cadastro"><span>{aluno.matricula || 'Sem matrícula'}</span><span className="historico__frequencia"><VerifiedOutlinedIcon fontSize="inherit" /> Freq. {carregando || erro || frequencia == null ? '—' : `${frequencia}%`}</span></div>
        </div>
        <div className="historico__media"><strong><StarRoundedIcon />{carregando || erro ? '—' : nota(media)}</strong><span>Média Geral</span></div>
      </div>
      <div className="historico__titulo"><h2><AssessmentOutlinedIcon /> Desempenho por problema</h2><Button disabled={somenteLeitura || carregando || !!erro || !grupos.length} onClick={() => setEditando(!editando)}>{editando ? 'Fechar edição' : 'Editar Notas'}</Button></div>
      {carregando ? <div className="historico__estado"><CircularProgress size={26} aria-label="Carregando histórico" /></div> : erro ? <Alert severity="error">{erro}</Alert> : !grupos.length ? <Alert severity="info">Ainda não há sessões concluídas com participação registrada para este aluno.</Alert> : (
        <div id="historico-problemas" className="historico__problemas">
          {grupos.map(({ problemaId, nome, mediaFinal, sessoes }, indice) => {
            return <article className="historico__problema" key={problemaId}>
              <header><h3><span className="historico__ponto" style={{ background: indice % 2 ? '#a44900' : 'var(--tutoria-botao-primario, #006b99)' }} />{nome}</h3><span className="historico__status">Sessões concluídas</span><strong className="historico__nota-problema">{nota(mediaFinal)}</strong></header>
              {sessoes.map(({ sessao, participacao, notaConsolidada, avaliacao, carregandoAvaliacao, erroAvaliacao }) => {
                const numeroSessao = obterNumeroSessaoNaTurma(todasSessoes, sessao.id);
                const papel = participacao.presente ? participacao.papelNome ?? 'Membro' : participacao.faltaJustificada ? 'Ausente (Justificado)' : 'Ausente';
                const destaque = !participacao.presente || /coord/i.test(papel);
                return <div className="historico__sessao" key={sessao.id}>
                  <div className="historico__linha"><span>Sessão {numeroSessao === null ? '—' : String(numeroSessao).padStart(2, '0')}</span><span className={`historico__papel${destaque ? ' historico__papel--destaque' : ''}`}>{papel}</span><time dateTime={sessao.dataPlanejada}>{sessao.dataPlanejada.slice(5, 10).split('-').reverse().join('/')}</time>{!participacao.presente && participacao.faltaJustificada ? <span className="historico__desconsiderada">Nota desconsiderada</span> : <strong className="historico__nota" title="Nota final da sessão">{nota(notaConsolidada.notaFinal)}</strong>}</div>
                  <details open={editando || undefined}>
                    <summary>{somenteLeitura ? 'Detalhes' : 'Detalhes e edição'}</summary>
                    {participacao.observacaoIndividual && <p>{participacao.observacaoIndividual}</p>}
                    {participacao.presente && <p>Nota do tutor: {nota(notaConsolidada.notaTutorComPapel)} / 10</p>}
                    {carregandoAvaliacao && <p role="status">Carregando detalhes da avaliação...</p>}
                    {erroAvaliacao && <Alert severity="warning">Não foi possível carregar os detalhes da avaliação.</Alert>}
                    {avaliacao?.itens.map(item => (
                      <p key={item.criterioModeloId}>
                        {criterios.find(criterio => criterio.criterioModeloId === item.criterioModeloId)?.nome ?? 'Critério'}: {nota(item.valorCalculado)}
                      </p>
                    ))}
                    {sessao.modeloAvaliacao !== 'DIRETA' && avaliacao?.papelNome && (
                      <div className="historico__avaliacao-papel">
                        <strong>{avaliacao.papelNome}</strong>
                        {avaliacao.nivelAvaliacaoPapel != null ? (
                          <p>
                            Desempenho: nível {avaliacao.nivelAvaliacaoPapel}
                            {avaliacao.percentualAvaliacaoPapel != null && ` (${nota(avaliacao.percentualAvaliacaoPapel)}%)`}
                            {avaliacao.descricaoAvaliacaoPapel && ` — ${avaliacao.descricaoAvaliacaoPapel}`}
                          </p>
                        ) : (
                          <p>Avaliação do papel ainda não registrada.</p>
                        )}
                        <p>
                          Bônus obtido: +{nota(avaliacao.bonusPapel)} de {nota(avaliacao.bonusPapelMaximo)} possível
                        </p>
                        <p>Nota do tutor com papel: {nota(avaliacao.notaComPapel)} / 10</p>
                      </div>
                    )}
                    <Button size="small" disabled={somenteLeitura || !participacao.presente} onClick={() => onEditar(sessao.id)}>Editar notas desta sessão</Button>
                  </details>
                </div>;
              })}
            </article>;
          })}
        </div>
      )}
    </section>
  );
}
