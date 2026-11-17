import { Box, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

export default function Footer() {
  return (
    <Box component="footer" sx={{ px: 3, py: 3, borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2 }}>
      <Typography variant="body2" color="text.secondary">Tutoria · Apoio à aprendizagem PBL</Typography>
      <Link component={RouterLink} to="/termos-de-uso" variant="body2">Termos de Uso</Link>
    </Box>
  );
}
