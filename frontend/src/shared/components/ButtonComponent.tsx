import type { ReactNode } from 'react';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import { Button, ButtonGroup, IconButton, Stack } from '@mui/material';

interface ButtonComponentProps {
	children?: ReactNode;
	onClick?: () => void;
}

export default function ButtonComponent({ children, onClick }: ButtonComponentProps) {
	return (
		<Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
			<Button variant="contained" color="primary" onClick={onClick}>
				{children ?? 'Salvar'}
			</Button>

			<Button variant="outlined" color="secondary">
				Cancelar
			</Button>

			<ButtonGroup variant="contained" aria-label="Ações">
				<Button startIcon={<SaveIcon />}>Salvar</Button>
				<Button color="error" startIcon={<DeleteIcon />}>
					Excluir
				</Button>
			</ButtonGroup>

			<IconButton color="error" aria-label="Excluir">
				<DeleteIcon />
			</IconButton>
		</Stack>
	);
}