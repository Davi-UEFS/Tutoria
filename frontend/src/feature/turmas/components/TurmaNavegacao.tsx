import { NavLink } from 'react-router-dom';
import { useBuscarTurmaPorId } from '../../../shared/hooks/query/useBuscarTurmaPorId';
import '../pages/SalaGeralPage.css';

const ABAS = [
  { rotulo: 'Geral', caminho: '', exata: true },
  { rotulo: 'Problemas', caminho: '/problemas' },
  { rotulo: 'Sessões', caminho: '/sessoes' },
  { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
  { rotulo: 'Turma', caminho: '/turma' },
];

interface TurmaNavegacaoProps {
  turmaId: string | undefined;
}

export function TurmaNavegacao({ turmaId }: TurmaNavegacaoProps) {
  const base = `/turmas/${turmaId}`;

  const { data: turma, error: erroTurma } = useBuscarTurmaPorId(turmaId || '');
  const nomeExibido = turma?.nome || erroTurma?.message || 'Carregando...';

  return (
    <div className="titulo-linha">
      <h1 className="titulo-linha__nome">{nomeExibido || 'Carregando...'}</h1>
      <nav className="abas" aria-label="Seções da turma">
        {ABAS.map((aba) => (
          <NavLink
            key={aba.rotulo}
            to={`${base}${aba.caminho}`}
            end
            className={({ isActive }) => (isActive ? 'aba aba--ativa' : 'aba')}
          >
            {aba.rotulo}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
