import { useState } from 'react';

import {
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
} from '@mui/material';

import CloseIcon from '@mui/icons-material/Close';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import InfoRoundedIcon from '@mui/icons-material/InfoRounded';

interface NavDrawerProps {
  open: boolean;
  onClose: () => void;
}

const NAV_LINKS = [
  {
    label: 'Início',
    href: '#inicio',
    icon: <HomeRoundedIcon />,
  },
  {
    label: 'Funcionalidades',
    href: '#controle',
    icon: <AutoAwesomeRoundedIcon />,
  },
  {
    label: 'Metodologia PBL',
    href: '#metodologia',
    icon: <MenuBookRoundedIcon />,
  },
  {
    label: 'Sobre nós',
    href: '#sobre',
    icon: <InfoRoundedIcon />,
  },
];

const NavDrawer = ({ open, onClose }: NavDrawerProps) => {
  const [activeLink, setActiveLink] = useState('#inicio');

  const handleNavigation = (href: string) => {
    setActiveLink(href);
    onClose();
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: {
            xs: 'min(280px, calc(100vw - 64px))',
            sm: 320,
          },
          boxSizing: 'border-box',
          backgroundColor: 'transparent',
          boxShadow: 'none',
          color: '#FFFFFF',
          overflowX: 'hidden',
          overflowY: 'auto',
        },
      }}
    >
      <Box
        role="presentation"
        sx={{
          width: '100%',
          minHeight: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'transparent',
          backgroundImage:
            'linear-gradient(to right, transparent 17px, #056AB5 20px)',
        }}
      >
        {/* Cabeçalho */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="flex-end"
          sx={{
            height: 72,
            px: 2,
            flexShrink: 0,
          }}
        >
          <IconButton
            aria-label="Fechar menu"
            onClick={onClose}
            sx={{
              color: '#FFFFFF',
              width: 44,
              height: 44,
              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.1)',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </Stack>

        <Divider
          sx={{
            ml: '48px',
            borderColor: 'rgba(255,255,255,0.15)',
          }}
        />

        {/* Links de navegação */}
        <List
          disablePadding
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            pt: 4,
            pb: 4,
            overflow: 'visible',
          }}
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeLink === link.href;

            return (
              <ListItemButton
                key={link.href}
                component="a"
                href={link.href}
                onClick={() => handleNavigation(link.href)}
                sx={{
                  position: 'relative',
                  height: 64,
                  minHeight: 64,
                  maxHeight: 64,
                  width: isActive ? '100%' : 'calc(100% - 24px)',
                  ml: isActive ? 0 : '24px',
                  boxSizing: 'border-box',
                  borderRadius: '36px 0 0 36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  px: 3,
                  gap: 1.5,
                  color: '#FFFFFF',
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  transition:
                    'margin-left 300ms ease, width 300ms ease, background-color 300ms ease, box-shadow 300ms ease',

                  ...(isActive && {
                    backgroundColor: '#1298F3',
                    boxShadow: '0 6px 14px rgba(0, 0, 0, 0.18)',
                    zIndex: 2,

                    '&:hover': {
                      backgroundColor: '#1298F3',
                    },
                  }),

                  '&:hover': {
                    backgroundColor: 'rgba(255,255,255,0.18)',
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 32,
                    width: 32,
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',

                    '& svg': {
                      fontSize: 22,
                    },
                  }}
                >
                  {link.icon}
                </ListItemIcon>

                <ListItemText
                  primary={link.label}
                  slotProps={{
                    primary: {
                      sx: {
                        fontSize: {
                          xs: 11,
                          sm: 12,
                        },
                        fontWeight: isActive ? 700 : 500,
                        lineHeight: 1.5,
                        whiteSpace: 'nowrap',
                      },
                    },
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>

        {/* Rodapé */}
        <Box sx={{ flexShrink: 0 }}>
          <Divider
            sx={{
              borderColor: 'rgba(255,255,255,0.15)',
            }}
          />
        </Box>
      </Box>
    </Drawer>
  );
};

export default NavDrawer;