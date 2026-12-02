import type { SystemStyleObject, Theme } from '@mui/system';

export const textFieldSx: SystemStyleObject<Theme> = {
  '& .MuiInputBase-input, & .MuiSelect-select': {
    color: 'var(--tutoria-texto, #000000)',
    fontWeight: 500,
  },
};
