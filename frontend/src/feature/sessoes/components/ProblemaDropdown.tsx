import React from 'react';
import { Select, MenuItem, Divider, Typography } from "@mui/material";

export interface ProblemaOption {
    id: string;
    titulo: string;
}

interface ProblemaDropdownProps {
    problemas: ProblemaOption[];
    value: string;
    onChange: (id: string) => void;
    placeholder?: string;
}

export const ProblemaDropdown: React.FC<ProblemaDropdownProps> = ({
    problemas,
    value,
    onChange,
    placeholder = "Selecione um problema"
}) => {
    return (
        <Select
            value={value}
            onChange={(e) => onChange(e.target.value as string)}
            fullWidth
            displayEmpty
            sx={{
                height: "40px",
                borderRadius: "8px",
                fontFamily: "'Poppins', sans-serif",
                fontWeight: 500,
                fontSize: "14px",
                color: "var(--tutoria-texto-secundario, #3F4850)",
                backgroundColor: "var(--tutoria-painel, #FFFFFF)",
                '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'var(--tutoria-borda, #E2E8F0)',
                },
            }}
            MenuProps={{
                slotProps: {
                    paper: {
                        sx: {
                            mt: '4px',
                            borderRadius: '12px',
                            border: '1px solid var(--tutoria-borda, #E2E8F0)',
                            boxShadow: '0px 8px 16px rgba(0, 0, 0, 0.14902)',
                            backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
                        }
                    },
                    list: {
                        sx: {
                            padding: 0, // Zera o padding para os itens colarem nas bordas
                            display: 'flex',
                            flexDirection: 'column',
                        }
                    }
                }
            }}
            renderValue={(selected) => {
                if (!selected) {
                    return (
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontSize: "14px", color: 'var(--tutoria-texto-secundario, #7E7E7E)' }}>
                            {placeholder}
                        </Typography>
                    );
                }
                const selectedProblema = problemas.find(p => p.id === selected);
                return selectedProblema ? selectedProblema.titulo : placeholder;
            }}
        >
            <MenuItem disabled value="" sx={{ display: 'none' }}>
                {placeholder}
            </MenuItem>

            {problemas.map((problema, index) => [
                <MenuItem
                    key={problema.id}
                    value={problema.id}
                    sx={{
                        p: '12px 16px',
                        fontFamily: "'Poppins', sans-serif",
                        fontWeight: 500,
                        fontSize: '14px',
                        color: 'var(--tutoria-texto-secundario, #3F4850)',
                        // Cor de fundo leve ao passar o rato (opcional para manter a consistência)
                        '&:hover': {
                            backgroundColor: 'var(--tutoria-superficie-sutil, #F7FAFC)'
                        }
                    }}
                >
                    {problema.titulo}
                </MenuItem>,
                // Adiciona o divisor apenas se não for o último item da lista
                index < problemas.length - 1 && (
                    <Divider key={`div-${problema.id}`} sx={{ m: '0 !important', borderColor: 'var(--tutoria-borda, #E2E8F0)' }} />
                )
            ])}
        </Select>
    );
};