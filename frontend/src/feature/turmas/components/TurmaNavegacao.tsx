import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import '../pages/SalaGeralPage.css';

const ABAS = [
  { rotulo: 'Geral', caminho: '', exata: true },
  { rotulo: 'Problemas', caminho: '/problemas' },
  { rotulo: 'Sessões', caminho: '/sessoes' },
  { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
  { rotulo: 'Turma', caminho: '/turma' },
];

const nomesTurmas = new Map<string, string>();

function obterNomeEmCache(turmaId: string | undefined): string | undefined {
  if (!turmaId) return undefined;

  const nomeEmMemoria = nomesTurmas.get(turmaId);
  if (nomeEmMemoria) return nomeEmMemoria;

  const nomePersistido = sessionStorage.getItem(`turma:${turmaId}:nome`);
  if (nomePersistido) {
    nomesTurmas.set(turmaId, nomePersistido);
  }
  return nomePersistido || undefined;
}

function nomeFoiCarregado(nomeTurma: string | undefined): nomeTurma is string {
  return Boolean(nomeTurma && nomeTurma !== 'Turma' && nomeTurma !== 'Carregando...');
}

interface TurmaNavegacaoProps {
  turmaId: string | undefined;
  nomeTurma?: string;
}

export function TurmaNavegacao({ turmaId, nomeTurma }: TurmaNavegacaoProps) {
  const base = `/turmas/${turmaId}`;
  const [nomeAnterior] = useState(() => obterNomeEmCache(turmaId));

  useEffect(() => {
    if (turmaId && nomeFoiCarregado(nomeTurma)) {
      nomesTurmas.set(turmaId, nomeTurma);
      sessionStorage.setItem(`turma:${turmaId}:nome`, nomeTurma);
    }
  }, [nomeTurma, turmaId]);

  const nomeExibido = nomeFoiCarregado(nomeTurma) ? nomeTurma : nomeAnterior;

  return (
    <div className="titulo-linha">
      <h1 className="titulo-linha__nome">{nomeExibido || 'Carregando...'}</h1>
      <nav className="abas" aria-label="Seções da turma">
        {ABAS.map((aba) => (
          <NavLink
            key={aba.rotulo}
            to={`${base}${aba.caminho}`}
            end={aba.exata}
            className={({ isActive }) => (isActive ? 'aba aba--ativa' : 'aba')}
          >
            {aba.rotulo}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
