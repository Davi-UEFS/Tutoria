import { Button } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

interface ActionButtonProps {
  label: string;
  onClick?: () => void;
  fullWidth?: boolean;
}

const ActionButton = ({
  label,
  onClick,
  fullWidth,
}: ActionButtonProps) => {
  return (
    <Button
      variant="contained"
      color="secondary"
      disableElevation
      onClick={onClick}
      fullWidth={fullWidth}
      endIcon={
        <ArrowForwardIcon fontSize="small" />
      }
      sx={{
        borderRadius: 999,
        px: 3,
        py: 1.1,
      }}
    >
      {label}
    </Button>
  );
};

export default ActionButton;