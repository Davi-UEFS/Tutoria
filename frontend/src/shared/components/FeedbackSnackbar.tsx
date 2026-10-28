import { Alert, Snackbar, type AlertColor } from '@mui/material';

interface FeedbackSnackbarProps {
  message: string | null;
  severity?: AlertColor;
  onClose: () => void;
}

export function FeedbackSnackbar({
  message,
  severity = 'error',
  onClose,
}: FeedbackSnackbarProps) {
  return (
    <Snackbar
      open={Boolean(message)}
      autoHideDuration={6000}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert severity={severity} variant="filled" onClose={onClose} sx={{ width: '100%' }}>
        {message}
      </Alert>
    </Snackbar>
  );
}
