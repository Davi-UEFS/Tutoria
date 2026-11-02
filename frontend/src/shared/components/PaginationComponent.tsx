import { Pagination, Stack } from '@mui/material';

interface PaginationComponentProps {
    paginaAtual: number;
    totalPaginas: number;
    onChange: (pagina: number) => void;
}

export default function PaginationComponent({
    paginaAtual,
    totalPaginas,
    onChange,
}: PaginationComponentProps) {
    if (totalPaginas <= 1) {
        return null;
    }

    const handleChange = (_: React.ChangeEvent<unknown>, valor: number) => {
        onChange(valor - 1);
    };

    return (
        <Stack alignItems="center" sx={{ mt: 2 }}>
            <Pagination
                count={totalPaginas}
                page={paginaAtual + 1}
                onChange={handleChange}
                color="primary"
            />
        </Stack>
    );
}