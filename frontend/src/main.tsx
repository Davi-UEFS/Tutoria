import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom'; // <--- 1. Importe o BrowserRouter
import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryDefaultOptions';

import App from './app/App';
import theme from './app/theme';
import './app/cores.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
            console.error('Não foi possível registrar o service worker do Tutoria.', error);
        });
    });
}

ReactDOM.createRoot(document.getElementById('root')!).render(

    <React.StrictMode>
    <QueryClientProvider client={queryClient}>
        <BrowserRouter> {/* <--- 2. Envolva a aplicação aqui */}
            <ThemeProvider theme={theme} defaultMode="light" modeStorageKey="tutoria-modo" noSsr>
                <CssBaseline enableColorScheme />
                <App />
            </ThemeProvider>
        </BrowserRouter>
    </QueryClientProvider>
    </React.StrictMode>
);
