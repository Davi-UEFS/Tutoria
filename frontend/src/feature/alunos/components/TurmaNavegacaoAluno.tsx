import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import '../../turmas/pages/SalaGeralPage.css';
import { turmaService } from '../../../shared/services/turmaService';

export const ABAS = [
  { rotulo: 'Geral', caminho: '' },
  { rotulo: 'Problemas', caminho: '/problemas' },
  { rotulo: 'Sessões', caminho: '/sessoes' },
  { rotulo: 'Colegas', caminho: '/integrantes' },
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
  const base = `/aluno/turmas/${turmaId}`;
  const [nomeAnterior] = useState(() => obterNomeEmCache(turmaId));
  const [nomeCarregado, setNomeCarregado] = useState<string>();

  useEffect(() => {
    if (turmaId && nomeFoiCarregado(nomeTurma)) {
      nomesTurmas.set(turmaId, nomeTurma);
      sessionStorage.setItem(`turma:${turmaId}:nome`, nomeTurma);
      setNomeCarregado(nomeTurma);
    }
  }, [nomeTurma, turmaId]);

  useEffect(() => {
    if (!turmaId || nomeFoiCarregado(nomeTurma) || nomeAnterior) return;

    let ativo = true;
    turmaService.buscarPorId(turmaId)
      .then((turma) => {
        if (!ativo) return;
        nomesTurmas.set(turmaId, turma.nome);
        sessionStorage.setItem(`turma:${turmaId}:nome`, turma.nome);
        setNomeCarregado(turma.nome);
      })
      .catch((error: unknown) => {
        console.error('Não foi possível carregar o nome da turma.', error);
        if (ativo) setNomeCarregado('Turma');
      });

    return () => {
      ativo = false;
    };
  }, [nomeAnterior, nomeTurma, turmaId]);

  const nomeExibido = nomeFoiCarregado(nomeTurma)
    ? nomeTurma
    : nomeCarregado || nomeAnterior;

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
