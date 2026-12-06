import React, { useState } from 'react';
import { IconButton, Menu, MenuItem, Divider, Typography, Box } from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';

interface SessaoOptionsMenuProps {
  onEdit?: () => void;
  onDelete?: () => void;
  editLabel?: string;
  deleteLabel?: string;
  disabled?: boolean;
}

export const SessaoOptionsMenu: React.FC<SessaoOptionsMenuProps> = ({
  onEdit,
  onDelete,
  editLabel = 'Editar sessão',
  deleteLabel = 'Arquivar sessão',
  disabled = false,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleEdit = () => {
    handleClose();
    if(onEdit) onEdit();
  };

  const handleDelete = () => {
    handleClose();
    if(onDelete) onDelete();
  };

  return (
    <Box>
      <IconButton
        onClick={handleClick}
        size="small"
        aria-label="Abrir ações"
        disabled={disabled}
        sx={{ color: 'var(--tutoria-texto-secundario, #3F4850)' }}
      >
        <MoreVertIcon />
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        slotProps={{
          paper: {
            sx: {
              width: '190px',
              mt: '4px',
              borderRadius: '12px',
              border: '1px solid var(--tutoria-borda, #E2E8F0)',
              boxShadow: '0px 8px 16px rgba(0, 0, 0, 0.14902)',
              backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
            }
          },
          list: {
            sx: {
              padding: '6px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'stretch',
              gap: '4px'
            }
          }
        }}
      >
        {onEdit && (
          <MenuItem
            onClick={handleEdit}
            sx={{
              width: '100%',
              minHeight: 40,
              borderRadius: '8px',
              padding: '8px 12px',
              gap: '10px',
              justifyContent: 'center',
              boxSizing: 'border-box',
              color: 'var(--tutoria-texto-secundario, #3F4850)',
              '&:hover': {
                backgroundColor: 'var(--tutoria-superficie-sutil, #F7FAFC)'
              }
            }}
          >
            <EditOutlinedIcon sx={{ fontSize: '18px' }} />
            <Typography sx={{
              fontFamily: "'Poppins', sans-serif",
              fontWeight: 500,
              fontSize: '13px',
              lineHeight: '20px'
            }}>
              {editLabel}
            </Typography>
          </MenuItem>
        )}

        {onEdit && onDelete && (
          <Divider sx={{ borderColor: 'var(--tutoria-borda, #E2E8F0)', my: '0 !important' }} />
        )}

        {onDelete && (
          <MenuItem
            onClick={handleDelete}
            sx={{
              width: '100%',
              minHeight: 40,
              borderRadius: '8px',
              padding: '8px 12px',
              gap: '10px',
              justifyContent: 'center',
              boxSizing: 'border-box',
              color: 'var(--tutoria-texto-erro, #DC2626)',
              '&:hover': {
                backgroundColor: 'var(--tutoria-fundo-erro, #FEF2F2)'
              }
            }}
          >
            <DeleteOutlineIcon sx={{ fontSize: '18px', color: 'var(--tutoria-texto-erro, #DC2626)' }} />
            <Typography sx={{
              fontFamily: "'Poppins', sans-serif",
              fontWeight: 600,
              fontSize: '13px',
              lineHeight: '20px'
            }}>
              {deleteLabel}
            </Typography>
          </MenuItem>
        )}
      </Menu>
    </Box>
  );
};