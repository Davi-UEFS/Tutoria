import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import { Button, ButtonGroup, IconButton, Stack } from '@mui/material';

export default function ButtonComponent() {
	return (
		<Stack direction="row" spacing={2} alignItems="center">
			<Button variant="contained" color="primary">
				Salvar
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