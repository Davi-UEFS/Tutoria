import { Button } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

interface ActionButtonProps {
  label: string;
  onClick?: () => void;
  fullWidth?: boolean;
}

/**
 * CTA laranja, arredondado, com seta — usado no header (desktop) e no hero.
 * Usa color="secondary" para herdar automaticamente as cores/hover do theme
 * (peso da fonte e textTransform já vêm de theme.typography.button).
 */
const ActionButton = ({ label, onClick, fullWidth }: ActionButtonProps) => {
  return (
    <Button
      variant="contained"
      color="secondary"
      disableElevation
      onClick={onClick}
      fullWidth={fullWidth}
      endIcon={<ArrowForwardIcon fontSize="small" />}
      sx={{ borderRadius: 999, px: 3, py: 1.1 }}
    >
      {label}
    </Button>
  );
};

export default ActionButton;
