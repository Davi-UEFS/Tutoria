import type { ComponentProps } from 'react';
import { Alert, FormControl, FormControlLabel, Radio, RadioGroup, Stack, Typography } from '@mui/material';
import CustomInput from '../../../shared/components/CustomInput';
import { SwitchComponent } from '../../../shared/components/SwitchComponent';
import { ProblemaDropdown } from './ProblemaDropdown';

type Problemas = ComponentProps<typeof ProblemaDropdown>['problemas'];
interface Props {
  problemas: Problemas;
  problemaId: string;
  setProblemaId: (valor: string) => void;
  data: string;
  setData: (valor: string) => void;
  autoavaliacao: boolean;
  setAutoavaliacao: (valor: boolean) => void;
  avaliacaoPares: boolean;
  setAvaliacaoPares: (valor: boolean) => void;
  modeloAvaliacao: 'RUBRICAS' | 'DIRETA';
  setModeloAvaliacao: (valor: 'RUBRICAS' | 'DIRETA') => void;
}

export function CamposSessao(p: Props) {
  const anoAtual = new Date().getFullYear();
  const anoSelecionado = Number(p.data.slice(0, 4));
  return <>
    <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: 'text.secondary', mt: 1 }}>Modelo de avaliação:</Typography>
    <FormControl component="fieldset" sx={{ mb: 2 }}>
      <RadioGroup row value={p.modeloAvaliacao} onChange={e => p.setModeloAvaliacao(e.target.value as 'RUBRICAS' | 'DIRETA')} sx={{ flexWrap: 'nowrap', '& .MuiFormControlLabel-label': { fontSize: { xs: 12, sm: 14 }, whiteSpace: 'nowrap' } }}>
        <FormControlLabel value="RUBRICAS" control={<Radio />} label="Avaliação por rubricas" />
        <FormControlLabel value="DIRETA" control={<Radio />} label="Avaliação direta" />
      </RadioGroup>
    </FormControl>
    <Stack direction="column" sx={{ mb: 2, mt: 1 }}>
      <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: 'text.secondary', mb: 0.5 }}>Problema:</Typography>
      <ProblemaDropdown problemas={p.problemas} value={p.problemaId} onChange={p.setProblemaId} />
    </Stack>
    <Stack direction="column" sx={{ mb: 2 }}>
      <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: 'text.secondary', mb: 0.5 }}>Data planejada:</Typography>
      <CustomInput type="date" value={p.data} onChange={e => p.setData(e.target.value)} />
      {p.data && anoSelecionado !== anoAtual && <Alert severity="info" sx={{ mt: 1 }}>
        A data escolhida é do ano {anoSelecionado}; confira se está correto.
      </Alert>}
    </Stack>
    <Stack spacing={1.5} sx={{ mb: 1 }}>
      <FormControlLabel sx={{ gap: 1 }} control={<SwitchComponent checked={p.autoavaliacao} onChange={e => p.setAutoavaliacao(e.target.checked)} />} label="Autoavaliação" />
      <FormControlLabel sx={{ gap: 1 }} control={<SwitchComponent checked={p.avaliacaoPares} onChange={e => p.setAvaliacaoPares(e.target.checked)} />} label="Avaliação em pares" />
    </Stack>
  </>;
}
