import React from 'react';
import { Switch, type SwitchProps } from '@mui/material';
import { styled } from '@mui/material/styles';

export const SwitchComponent = styled((props: SwitchProps) => (
    <Switch focusVisibleClassName=".Mui-focusVisible" disableRipple {...props} />
))(({ theme }) => ({
    width: 44,
    height: 24,
    padding: 0,
    '& .MuiSwitch-switchBase': {
        padding: 2,
        margin: 0,
        transitionDuration: '300ms',
        '&.Mui-checked': {
            transform: 'translateX(20px)',
            color: '#fff',
            '& + .MuiSwitch-track': {
                backgroundColor: '#056AB5', // Cor do estado ON
                opacity: 1,
                border: 0,
            },
        },
    },
    '& .MuiSwitch-thumb': {
        boxSizing: 'border-box',
        width: 20,
        height: 20,
        backgroundColor: '#FFFFFF',
        boxShadow: 'none', // Remove sombras extra do MUI se necessário
    },
    '& .MuiSwitch-track': {
        borderRadius: 9999,
        backgroundColor: '#64748B', // Cor do estado OFF
        opacity: 1,
        transition: theme.transitions.create(['background-color'], {
            duration: 300,
        }),
    },
}));