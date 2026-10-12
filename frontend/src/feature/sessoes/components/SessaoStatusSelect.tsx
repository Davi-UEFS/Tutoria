import { Select, MenuItem, Divider } from "@mui/material";

interface SessaoStatusSelectProps {
    onChange: (value: string) => void;
    status: string;
}

export const SessaoStatusSelect: React.FC<SessaoStatusSelectProps> = ({
    onChange, status
}) => {

    return (
        <Select
            value={status}
            onChange={(e) => onChange(e.target.value)}
            fullWidth
            displayEmpty
            sx={{
                height: "40px", // Ajuste a altura para bater com o seu CustomInput
                borderRadius: "8px",
                fontFamily: "'Poppins', sans-serif",
                fontWeight: 500,
                fontSize: "14px",
                color: "#3F4850",
                backgroundColor: "#FFFFFF",
                '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#E2E8F0',
                },
            }}
            MenuProps={{
                slotProps: {
                    paper: {
                        sx: {
                            mt: '4px',
                            borderRadius: '12px',
                            border: '1px solid #E2E8F0',
                            boxShadow: '0px 8px 16px rgba(0, 0, 0, 0.14902)',
                            backgroundColor: '#FFFFFF',
                        }
                    },
                    list: {
                        sx: {
                            padding: 0, // Zera o padding para as linhas tocarem as bordas
                            display: 'flex',
                            flexDirection: 'column',
                        }
                    }
                }
            }}
        >
            {/* O value deve ser exatamente igual ao Enum do Java */}
            <MenuItem value="PLANEJADA" sx={{ p: '12px 16px', fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: '14px', color: '#3F4850' }}>
                Planejada
            </MenuItem>
            <Divider sx={{ m: '0 !important', borderColor: '#E2E8F0' }} />

            <MenuItem value="EM_ANDAMENTO" sx={{ p: '12px 16px', fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: '14px', color: '#3F4850' }}>
                Em andamento
            </MenuItem>
            <Divider sx={{ m: '0 !important', borderColor: '#E2E8F0' }} />

            <MenuItem value="CONCLUIDA" sx={{ p: '12px 16px', fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: '14px', color: '#3F4850' }}>
                Concluída
            </MenuItem>
            <Divider sx={{ m: '0 !important', borderColor: '#E2E8F0' }} />

            <MenuItem value="ARQUIVADA" sx={{ p: '12px 16px', fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: '14px', color: '#3F4850' }}>
                Arquivada
            </MenuItem>
        </Select>
    )
}