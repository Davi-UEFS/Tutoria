import { useEffect, useRef, useState } from 'react';
import { copiarTexto } from '../utils/copiarTexto';
import { IconCopy, IconShare } from './icons';

interface Props {
  codigo: string | null;
  linkAcesso: string | null;
}

type Aviso = 'codigo' | 'link' | 'erro' | null;

const MENSAGENS: Record<Exclude<Aviso, null>, string> = {
  codigo: 'Código copiado!',
  link: 'Link de acesso copiado!',
  erro: 'Não foi possível copiar.',
};

export default function CodigoConvite({ codigo, linkAcesso }: Props) {
  const [aviso, setAviso] = useState<Aviso>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const mostrarAviso = (valor: Aviso) => {
    setAviso(valor);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAviso(null), 2200);
  };

  const copiarCodigo = async () => {
    if (!codigo) return;
    mostrarAviso((await copiarTexto(codigo)) ? 'codigo' : 'erro');
  };

  // Botão de compartilhar: copia o link de acesso gerado pelo back.
  const copiarLink = async () => {
    if (!linkAcesso) return;
    mostrarAviso((await copiarTexto(linkAcesso)) ? 'link' : 'erro');
  };

  return (
    <div className="convite">
      <div className="convite__info">
        <span className="convite__rotulo">Código de convite</span>
        <strong className="convite__codigo">{codigo ?? '—'}</strong>
      </div>

      <button type="button" className="convite__botao convite__botao--copiar" onClick={copiarCodigo} disabled={!codigo}>
        <IconCopy width={17} height={17} />
        Copiar
      </button>

      <button
        type="button"
        className="convite__botao convite__botao--icone"
        onClick={copiarLink}
        disabled={!linkAcesso}
        aria-label="Copiar link de acesso da turma"
        title="Copiar link de acesso"
      >
        <IconShare width={18} height={18} />
      </button>

      <span className="convite__aviso" role="status" aria-live="polite">
        {aviso ? MENSAGENS[aviso] : ''}
      </span>
    </div>
  );
}