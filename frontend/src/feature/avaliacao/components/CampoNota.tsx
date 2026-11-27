import { useEffect, useState } from 'react';
import { TextField } from '@mui/material';

interface CampoNotaProps {
  nome: string;
  nota: number | undefined;
  peso: number;
  disabled: boolean;
  onChange: (nota: number | undefined) => void;
  onBlur: () => void;
}

export default function CampoNota({ nome, nota, peso, disabled, onChange, onBlur }: CampoNotaProps) {
  const [texto, setTexto] = useState(nota?.toString().replace('.', ',') ?? '');

  useEffect(() => {
    if (nota !== undefined) setTexto(nota.toString().replace('.', ','));
  }, [nota]);

  const numero = Number(texto.replace(',', '.'));
  const invalida = texto !== '' &&
    (!/^\d+(?:[.,]\d*)?$/.test(texto) || !Number.isFinite(numero) || numero < 0 || numero > 10);

  return (
    <TextField
      fullWidth
      size="small"
      label={`Nota de ${nome}`}
      placeholder="0 a 10"
      value={texto}
      disabled={disabled}
      error={invalida}
      slotProps={{ htmlInput: { inputMode: 'decimal' } }}
      onChange={(event) => {
        const valor = event.target.value;
        const novaNota = Number(valor.replace(',', '.'));
        setTexto(valor);
        onChange(valor.trim() !== '' && /^\d+(?:[.,]\d*)?$/.test(valor) &&
          Number.isFinite(novaNota) && novaNota >= 0 && novaNota <= 10 ? novaNota : undefined);
      }}
      onBlur={onBlur}
      helperText={invalida ? 'Informe uma nota de 0 a 10.' : nota === undefined
        ? 'Aceita notas decimais, como 8,3.'
        : `${(nota * 10).toLocaleString('pt-BR')}% de aproveitamento · ${(nota * peso / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ponto(s) na nota do tutor`}
      sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
    />
  );
}
